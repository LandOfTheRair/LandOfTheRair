// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config();
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('source-map-support').install();

import { GameServerEvent } from '@lotr/interfaces';
import { consoleError, consoleLog, errorsFlush } from '@lotr/logger';
import path from 'path';
import { isMainThread, Worker } from 'worker_threads';
import * as meta from '../../content/_output/meta.json';
import { loggingInit, serverVersion } from './logging';

const kill = async (code = 0) => {
  await errorsFlush();
  process.exit(code);
};

if (isMainThread) {
  loggingInit();

  consoleLog(
    'Master:Init',
    `Starting v${serverVersion()} (${process.env.NODE_ENV ?? 'development'}), content ${meta.hash}, node ${process.version}`,
  );

  const workers: Record<string, Worker | null> = {
    networking: null,
    gameloop: null,
  };

  const reinit = () => {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    createWorker('networking', 'WebsocketWorker');
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    createWorker('gameloop', 'GameloopWorker');
  };

  const createWorker = (worker, name) => {
    if (workers[worker]) {
      workers[worker]?.terminate();
      delete workers[worker];
    }

    const createdWorker = new Worker(path.join(__dirname, 'start-worker.js'), {
      workerData: { worker, name },
    });

    createdWorker.on('message', (msg) => {
      // only the networking worker's own routes can ask for a reboot
      const isInternal = worker === 'networking' && msg.__internal === true;

      if (isInternal && msg.type === GameServerEvent.ForceReboot) {
        consoleLog(
          'Master:ForceReboot',
          'Killing game... hopefully the server restarts!',
        );
        // eslint-disable-next-line @typescript-eslint/no-use-before-define
        saveAndExit('force reboot');
        return;
      }

      if (isInternal && msg.type === GameServerEvent.ForceRebootLocal) {
        consoleLog(
          'Master:ForceRebootLocal',
          'Killing game... hopefully the server restarts!',
        );

        reinit();
        return;
      }

      const target = msg.target;
      if (!target) {
        consoleError(
          `Worker:${worker}:TargetCheck`,
          new Error(`Message ${JSON.stringify(msg)} has no target.`),
        );
      }

      delete msg.target;

      workers[target]?.postMessage(msg);
    });

    createdWorker.on('messageerror', (err) => {
      consoleError(`Worker:${worker}:MessageError`, err);
    });

    createdWorker.on('error', (err) => {
      consoleError(`Worker:${worker}:Error`, err);
    });

    createdWorker.on('exit', (code) => {
      // a worker replaced by a local reboot is terminated on purpose
      if (workers[worker] !== createdWorker) return;

      // eslint-disable-next-line @typescript-eslint/no-use-before-define
      onWorkerExit(worker, code);
    });

    workers[worker] = createdWorker;
  };

  createWorker('networking', 'WebsocketWorker');
  createWorker('gameloop', 'GameloopWorker');

  let isShuttingDown = false;

  // a second signal skips the save, so a hung save can still be killed
  const saveAndExit = (reason: string, code = 0) => {
    const gameloop = workers.gameloop;
    if (isShuttingDown || !gameloop) {
      kill(code);
      return;
    }

    isShuttingDown = true;
    consoleLog('Master:Shutdown', `Got ${reason}, saving before exit...`);

    gameloop.once('exit', () => kill(code));
    setTimeout(() => kill(code), 30_000);
    gameloop.postMessage({ __shutdown: true });
  };

  // the process can't serve players with either worker gone, so it exits for the process manager to restart
  const onWorkerExit = (worker: string, code: number) => {
    workers[worker] = null;
    if (isShuttingDown) return;

    consoleError(
      `Worker:${worker}:Exit`,
      new Error(`Worker exited with code ${code}`),
    );
    saveAndExit(`${worker} worker exit`, 1);
  };

  ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((signal) => {
    process.on(signal, () => saveAndExit(signal));
  });

  process.on('unhandledRejection', (error) => {
    consoleError('Master:UR', error);
  });

  process.on('uncaughtException', (error) => {
    consoleError('Master:UE', error);

    // a second call would skip a save that is already running
    if (!isShuttingDown) saveAndExit('uncaught exception', 1);
  });
}
