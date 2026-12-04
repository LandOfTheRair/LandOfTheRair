import 'reflect-metadata';

import { parentPort } from 'worker_threads';

import { GameServerResponse } from '@lotr/interfaces';
import { consoleError, consoleLog } from '@lotr/logger';
import { tickProfiler } from '@lotr/core';
import { once } from 'events';
import { performance } from 'perf_hooks';
import { WebsocketCommandHandler } from '../helpers';
import { GameEvent } from '../interfaces';

export class GameloopWorker {
  private wsCommands: WebsocketCommandHandler;

  async start() {
    consoleLog('GAME:Init', 'Starting game loop...');

    parentPort?.on('message', (message) => {
      this.handleMessage(message);
    });

    process.on('unhandledRejection', (error: any) => {
      const blacklistedErrors = ['ConnectTimeoutError'];
      if (blacklistedErrors.some((b) => error.name?.includes(b))) {
        return;
      }

      consoleError('GAME:UR', error);
    });

    process.on('uncaughtException', (error) => {
      consoleError('GAME:UE', error);
    });

    consoleLog('GAME:Init', 'Creating WSCMD...');
    this.wsCommands = new WebsocketCommandHandler();
    this.wsCommands.init((id, data) => this.emit(id, data));

    // forward periodic tick profiles to the networking worker for /debug/ticks
    this.wsCommands.game.onTickProfile((summary) => {
      parentPort?.postMessage({ target: 'networking', __tickProfile: summary });
    });

    await once((this.wsCommands.game as any).gameEvents, GameEvent.GameStarted);
    parentPort?.postMessage({ target: 'networking', __ready: true });
  }

  // parse / send to the appropriate API command
  private async handleMessage(msg) {
    if (msg.__shutdown) {
      await this.wsCommands?.game.saveBeforeShutdown();
      process.exit(0);
    }

    const { socketId, type, ...args } = msg;
    if (!type) {
      this.emit(socketId, {
        type: GameServerResponse.Error,
        error: 'You must specify a `type` when sending commands.',
      });
      return;
    }

    try {
      // only the synchronous portion blocks the game thread, so that's what we time
      const start = performance.now();
      const action = this.wsCommands.doAction(type, args, socketId);
      tickProfiler.recordMessage(type, performance.now() - start);

      await action;
    } catch (e) {
      const blacklistedErrors = ['Not logged in.', 'Not in game.'];

      if (!blacklistedErrors.includes((e as Error).message)) {
        consoleError('GAME:ERROR:CMD', e as Error);
        consoleError('GAME:ERROR:DATA', msg);

        if (process.env.NODE_ENV !== 'production') {
          this.emit(socketId, {
            type: GameServerResponse.Error,
            error: (e as Error).message,
          });
        }
      }
    }
  }

  // send to networking loop
  private emit(socketId, data) {
    parentPort?.postMessage({ target: 'networking', socketId, ...data });
  }
}
