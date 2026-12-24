import { discordLobbyChannelUpdate, discordRolesUpdate } from '@lotr/discord';
import { corpsesHeldDrop, corpsesInHandsDelete } from '@lotr/ground';
import type { Account, Player } from '@lotr/db';
import { dbPlayerAccountInfoLoad, dbPlayerDailyInfoLoad } from '@lotr/db';
import { Injectable } from 'injection-js';

import type { IAccount } from '@lotr/interfaces';
import { GameAction, GameServerResponse } from '@lotr/interfaces';
import { characterLocation, consoleError, consoleLog } from '@lotr/logger';
import { BaseService } from '../../models/BaseService';

import {
  wsBroadcast,
  wsSendToSocket,
  worldMapDoorCheckOnLogin,
  worldMapJoin,
  worldMapLeave,
  partyLeave,
  playerMigrate,
  playerSave,
} from '@lotr/core';
import {
  lobbyAccountWorkTrack,
  lobbyAddUser,
  lobbyDiscordUserCount,
  lobbyDiscordUserCountSet,
  lobbyGetAccount,
  lobbyGetOnlineUsernames,
  lobbyPlayerJoinGame,
  lobbyPlayerLeaveGame,
  lobbyRemoveUser,
} from '@lotr/lobby';
import type { ILobbyCommand } from '../../interfaces';
import * as commands from './lobby-commands';
import { worldPlayerGet } from '@lotr/core';

@Injectable()
export class LobbyManager extends BaseService {
  private lobbyCommands: Record<string, ILobbyCommand> = {};

  public get simpleOnlineAccounts() {
    return lobbyGetOnlineUsernames()
      .map((username) => {
        const fullAccount = lobbyGetAccount(username);
        if (!fullAccount) return undefined;

        const strippedAccount = this.game.accountDB.simpleAccount(fullAccount);
        strippedAccount.inGame = fullAccount.inGame;
        return strippedAccount;
      })
      .filter(Boolean) as IAccount[];
  }

  public init() {
    this.initCommands();
  }

  public joinLobby(account: Account): void {
    lobbyAddUser(account.username, account);
    discordLobbyChannelUpdate();
    discordRolesUpdate(account);
  }

  public leaveLobby(username: string): void {
    lobbyRemoveUser(username);
    discordLobbyChannelUpdate();
  }

  public async joinGame(account: Account, player: Player): Promise<void> {
    await dbPlayerAccountInfoLoad(player, account);
    playerMigrate(player, account);
    await dbPlayerDailyInfoLoad(player, account);
    worldMapDoorCheckOnLogin(player);
    this.game.playerManager.addPlayerToGame(player);
    worldMapJoin(this.game, player);
    corpsesInHandsDelete(player);

    lobbyPlayerJoinGame(account.username);
    discordLobbyChannelUpdate();

    consoleLog(
      'Game:Join',
      `${account.username}/${player.name} entered at ${characterLocation(player)}.`,
    );
  }

  public leaveGame(username: string): void {
    const player = worldPlayerGet(username);
    if (!player) {
      throw new Error(
        `Lobby leave game could not get player for username ${username}`,
      );
    }

    partyLeave(player);
    worldMapLeave(this.game, player as Player, true);
    lobbyAccountWorkTrack(
      username,
      playerSave(player as Player).catch((e) =>
        consoleError('Game:LeaveSave', e, `${username}/${player.name}`),
      ),
    );

    consoleLog(
      'Game:Leave',
      `${username}/${player.name} left at ${characterLocation(player)}.`,
    );
    this.game.playerManager.removePlayerFromGame(player);
    corpsesHeldDrop(player);

    lobbyPlayerLeaveGame(username);
    discordLobbyChannelUpdate();
  }

  public forceLeaveGame(username: string) {
    this.leaveGame(username);

    wsBroadcast({
      action: GameAction.ChatUserLeaveGame,
      username,
    });

    wsSendToSocket(username, {
      action: GameAction.GameQuit,
    });
  }

  // check if an account is in game
  public hasJoinedGame(username: string): boolean {
    if (worldPlayerGet(username)) {
      return true;
    } else {
      return false;
    }
  }

  // set the number of online discord users with "Online In Lobby"
  public setDiscordOnlineCount(count: number) {
    const oldCount = lobbyDiscordUserCount();
    lobbyDiscordUserCountSet(count);

    if (count !== oldCount) {
      wsBroadcast({
        type: GameServerResponse.UserCountUpdate,
        count,
      });
    }
  }

  public hasCommand(cmd: string): boolean {
    return !!this.lobbyCommands[cmd];
  }

  public getCommandSyntax(cmd: string): string {
    return this.lobbyCommands[cmd].syntax;
  }

  public async doCommand(
    cmd: string,
    message: string,
    emit: (args) => void,
  ): Promise<boolean> {
    if (!this.lobbyCommands[cmd]) return false;
    return this.lobbyCommands[cmd].do(message, this.game, emit);
  }

  private initCommands() {
    Object.values(commands).forEach((command) => {
      const cmdInst = new command();
      this.lobbyCommands[cmdInst.name] = cmdInst;
    });
  }

  public isConnectedGm(username: string) {
    if (username === '★System') return true;
    const account = lobbyGetAccount(username);
    if (!account) return false;
    return account.isGameMaster;
  }
}
