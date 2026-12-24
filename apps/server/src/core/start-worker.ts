import { workerData } from 'worker_threads';
import { loggingInit, workerFatal } from './logging';

// eslint-disable-next-line @typescript-eslint/no-require-imports
require('source-map-support').install();

loggingInit();

// eslint-disable-next-line @typescript-eslint/no-require-imports
const worker = require(`./${workerData.worker}`);

const workerClass = worker[workerData.name];

const workerClassInst = new workerClass();

workerClassInst
  .start()
  .catch((e: unknown) => workerFatal(`Worker:${workerData.worker}:Start`, e));
