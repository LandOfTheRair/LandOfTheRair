import {
  consoleError,
  errorsFlush,
  initializeRollbar,
  initializeWinston,
  setShouldLogCrashContext,
} from '@lotr/logger';
import fs from 'fs-extra';
import path from 'path';

export function serverVersion(): string {
  try {
    const root = path.join(__dirname, '..', '..', '..', '..', '..');
    return fs.readJSONSync(path.join(root, 'package.json')).version;
  } catch {
    return 'unknown';
  }
}

// logger state is per thread, so the main thread and each worker call this before anything else
export function loggingInit(): void {
  setShouldLogCrashContext(!!process.env.LOG_CRASH_CONTEXT);

  if (process.env.ROLLBAR_TOKEN) {
    initializeRollbar(process.env.ROLLBAR_TOKEN, serverVersion());
  }

  initializeWinston();
}

// a worker that can't start would otherwise sit idle with the process still up
export async function workerFatal(tag: string, error: unknown): Promise<void> {
  consoleError(tag, error);
  await errorsFlush();
  process.exit(1);
}
