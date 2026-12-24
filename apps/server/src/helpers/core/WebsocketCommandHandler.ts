import type { IServerAction, IWebsocketCommandHandler } from '@lotr/interfaces';
import { GameServerEvent, GameServerResponse } from '@lotr/interfaces';
import { lobbyGetAccount } from '@lotr/lobby';
import {
  consoleError,
  consoleLog,
  consoleWarn,
  redactSecrets,
} from '@lotr/logger';
import { ReflectiveInjector, resolveDependencies } from 'injection-js';
import { isString } from 'lodash';
import * as Actions from '../../actions';
import { Game } from './Game';

export class WebsocketCommandHandler implements IWebsocketCommandHandler {
  public game: Game;

  private actions: Record<string, IServerAction> = {};
  private accountSocketIds: Record<string, string> = {};

  private emitCallback: (id, data) => void;

  public async init(emitCallback: (id, data) => void) {
    consoleLog('WSCMD', 'Initializing WSCMD...');

    this.emitCallback = emitCallback;

    consoleLog('WSCMD', 'Loading WS actions...');
    Object.keys(Actions).forEach((actionKey) => {
      const action: IServerAction = new Actions[actionKey]();

      this.actions[action.type] = action;
    });

    consoleLog('WSCMD', 'Initializing injector...');
    const injector = ReflectiveInjector.resolveAndCreate(
      resolveDependencies(Game),
    );
    this.game = injector.get(Game);

    consoleLog('WSCMD', 'Starting game...');
    await this.game.init(this);
  }

  public async doAction(
    type: GameServerEvent,
    data: any,
    socketId: string,
  ): Promise<void> {
    const action = this.actions[type];
    if (!action) {
      consoleError(
        'WSCmdHandler',
        new Error(`Action type ${type} does not exist.`),
      );
      return;
    }

    if (!action.validate(data)) {
      consoleError(
        'WSCmdHandler',
        new Error(
          `Action type ${type} is not valid with keys ${JSON.stringify(redactSecrets(data))}.`,
        ),
      );
      return;
    }

    // a socket that lost its account to a newer login can't log that newer session out
    const registeredSocketId = this.accountSocketIds[data.username];
    if (
      type === GameServerEvent.Logout &&
      registeredSocketId &&
      registeredSocketId !== socketId
    ) {
      return;
    }

    const broadcast = (args) => this.emitCallback(null, args);
    const emit = (args) => this.emitCallback(socketId, args);
    const register = (username) =>
      this.registerAccountSocket(username, socketId);
    const unregister = (username) => this.unregisterAccountSocket(username);

    if (action.requiresLoggedIn && !action.canBeUnattended) {
      // a socket with no account would otherwise match a user named undefined or null
      const account = isString(data.username)
        ? lobbyGetAccount(data.username)
        : undefined;
      if (!account) {
        const blacklistedActionsForLogging = [
          GameServerEvent.QuitGame,
          GameServerEvent.Logout,
        ];
        if (!blacklistedActionsForLogging.includes(action.type)) {
          consoleWarn(
            'WSCmdHandler',
            `Not logged in and trying to do ${type} with ${JSON.stringify(redactSecrets(data))}.`,
          );
        }
        return;
      }

      data.account = account;
    }

    const res = await action.act(
      this.game,
      { broadcast, emit, register, unregister },
      data,
    );
    if (res && res.message) {
      if (res.wasSuccess) {
        emit({
          type: GameServerResponse.SendNotification,
          message: res.message,
        });
      } else {
        emit({
          type: GameServerResponse.Error,
          error: res.message,
        });
      }
    }
  }

  public broadcast(data): void {
    this.emitCallback(null, data);
  }

  public sendToSocket(username: string, data: any): void {
    // if they've disconnected, and something gets sent to them, it will technically be broadcast
    // that's not ideal, so we make sure we have somewhere to send this first
    if (!this.accountSocketIds[username]) return;
    this.emitCallback(this.accountSocketIds[username], data);
  }

  private registerAccountSocket(username: string, socketId: string) {
    this.accountSocketIds[username] = socketId;
  }

  private unregisterAccountSocket(username: string) {
    delete this.accountSocketIds[username];
  }
}
