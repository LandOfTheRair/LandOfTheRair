import 'reflect-metadata';

import { parentPort } from 'worker_threads';

import { GameServerResponse } from '@lotr/interfaces';
import {
  characterLocation,
  consoleError,
  consoleLog,
  consoleWarn,
  redactSecrets,
  toError,
} from '@lotr/logger';
import { tickProfiler, worldPlayerGet } from '@lotr/core';
import { randomBytes } from 'crypto';
import { once } from 'events';
import { performance } from 'perf_hooks';
import { WebsocketCommandHandler } from '../helpers';
import { GameEvent } from '../interfaces';

const SLOW_COMMAND_MS = 50;

function commandErrorContext(msg): Record<string, unknown> {
  const player = msg.username ? worldPlayerGet(msg.username) : undefined;
  const who = player
    ? { character: player.name, location: characterLocation(player) }
    : {};

  return { ...redactSecrets(msg), ...who };
}

export class GameloopWorker {
  private wsCommands: WebsocketCommandHandler;

  async start() {
    consoleLog('GAME:Init', 'Starting game loop...');

    parentPort?.on('message', (message) => {
      this.handleMessage(message);
    });

    process.on('unhandledRejection', (reason) => {
      const error = toError(reason);
      const blacklistedErrors = ['ConnectTimeoutError'];
      if (blacklistedErrors.some((b) => error.name.includes(b))) {
        return;
      }

      consoleError('GAME:UR', error);
    });

    process.on('uncaughtException', (error) => {
      consoleError('GAME:UE', error);
    });

    consoleLog('GAME:Init', 'Creating WSCMD...');
    this.wsCommands = new WebsocketCommandHandler();
    const init = this.wsCommands.init((id, data) => this.emit(id, data));

    // forward periodic tick profiles to the networking worker for /debug/ticks
    this.wsCommands.game.onTickProfile((summary) => {
      parentPort?.postMessage({ target: 'networking', __tickProfile: summary });
    });

    // waiting on init as well turns a failed startup into a rejection here
    await Promise.all([
      init,
      once((this.wsCommands.game as any).gameEvents, GameEvent.GameStarted),
    ]);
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
      const elapsed = performance.now() - start;
      tickProfiler.recordMessage(type, elapsed);

      if (elapsed > SLOW_COMMAND_MS) {
        consoleWarn(
          'GAME:SlowCmd',
          `${type} took ${elapsed.toFixed(1)}ms`,
          redactSecrets(msg),
        );
      }

      await action;
    } catch (e) {
      this.reportCommandError(msg, toError(e));
    }
  }

  private reportCommandError(msg, error: Error) {
    const blacklistedErrors = ['Not logged in.', 'Not in game.'];
    if (blacklistedErrors.includes(error.message)) return;

    // the player sees the ref, so a bug report can be matched to this log line
    const ref = randomBytes(4).toString('hex');
    consoleError('GAME:ERROR:CMD', error, { ref, ...commandErrorContext(msg) });

    const isProduction = process.env.NODE_ENV === 'production';
    this.emit(msg.socketId, {
      type: GameServerResponse.Error,
      error: isProduction
        ? `Something went wrong (ref ${ref}).`
        : error.message,
    });
  }

  // send to networking loop
  private emit(socketId, data) {
    parentPort?.postMessage({ target: 'networking', socketId, ...data });
  }
}
