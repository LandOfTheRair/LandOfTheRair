import type { Account } from '@lotr/db';
import {
  dbPlayerDelete,
  dbPlayerPopulate,
  dbPlayerSave,
  dbPlayersSave,
  ObjectId,
  Player,
  PlayerLockers,
  PlayerStatistics,
  dbCollectionGet,
} from '@lotr/db';
import { Injectable } from 'injection-js';

import { healToFull, syncBaseStatistics } from '@lotr/characters';
import { settingGameGet, itemCreate } from '@lotr/content';
import { playerClassBecome } from '@lotr/core';
import { initializeCharacter } from '@lotr/initializers';
import type { IPlayer } from '@lotr/interfaces';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class CharacterDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(Player);
    coll.createIndex({ name: 1 });

    const stats = dbCollectionGet(PlayerStatistics);
    stats.createIndex({ name: 1 });
  }

  public async createCharacter(
    account: Account,
    { slot, name, allegiance, baseclass, gender, weapons },
  ): Promise<IPlayer> {
    const oldPlayerSlot = account.players.findIndex(
      (char) => char?.charSlot === slot,
    );

    const { baseXP, baseRep } = settingGameGet('character');

    let lockers = new PlayerLockers();
    lockers._id = new ObjectId();

    let startingXP = baseXP ?? 1000;
    let startingSkills = {};

    if (oldPlayerSlot !== -1) {
      const oldPlayer = account.players[oldPlayerSlot];
      startingXP = Math.max(
        baseXP ?? 1000,
        Math.floor(account.players[oldPlayerSlot].exp / 2),
      );
      lockers = oldPlayer.lockers as PlayerLockers;
      startingSkills = oldPlayer.skills;

      await dbPlayerDelete(account.players[oldPlayerSlot] as Player);
      account.players.splice(oldPlayerSlot, 1);
    }

    const characterDetails = this.game.characterRoller.rollCharacter({
      allegiance,
      baseclass,
      weapons,
    });

    const player = new Player();
    Object.assign(player, initializeCharacter());
    player._id = new ObjectId();

    player._account = account._id;

    await dbPlayerPopulate(player, account);

    Object.keys(characterDetails.items).forEach((itemSlot) => {
      player.items.equipment[itemSlot] = characterDetails.items[itemSlot];
    });

    player.charSlot = slot;
    player.name = name;
    player.allegiance = allegiance;
    player.baseClass = baseclass;
    player.gender = gender;
    player.currency = { gold: characterDetails.gold };
    player.stats = characterDetails.stats;
    player.skills = characterDetails.skills;
    player.traits.tp = 2;
    player.allegianceReputation[player.allegiance] = baseRep ?? 500;

    // load old player data
    player.exp = startingXP;
    player.paidSkills = startingSkills;

    player.lockers = lockers;
    player._lockers = lockers._id;

    playerClassBecome(player, player.baseClass);
    healToFull(player);

    player.items.sack.items = [itemCreate('Newbie Book')];

    account.players.push(player);
    await this.savePlayer(player);

    return player;
  }

  public async saveAllPlayers(players: Player[]): Promise<any> {
    players.forEach((player) => {
      this.game.playerHelper.reformatPlayerBeforeSave(player);
      syncBaseStatistics(player);
    });

    return dbPlayersSave(players);
  }

  public async savePlayer(player: Player): Promise<void> {
    this.game.playerHelper.reformatPlayerBeforeSave(player);
    syncBaseStatistics(player);

    await dbPlayerSave(player);
  }
}
