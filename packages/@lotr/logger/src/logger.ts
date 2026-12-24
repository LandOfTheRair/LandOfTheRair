import { inspect } from 'node:util';
import Rollbar from 'rollbar';
import Winston from 'winston';
import { currentCrashContext } from './crash-context';
import { errorRepeatCount } from './error-repeat';

const CRASH_CONTEXT_SENT = 30;
const FLUSH_TIMEOUT_MS = 3000;

let rollbar: Rollbar | undefined;
let winston: Winston.Logger | undefined;

function _logWithTs(
  type: 'info' | 'warn' | 'error' | 'debug',
  tag: string,
  ...args: any[]
) {
  // eslint-disable-next-line no-console
  const fallback = () => console[type](tag, ...args);

  if (!winston) {
    fallback();
    return;
  }

  try {
    const text = args
      .map((arg) => (typeof arg === 'string' ? arg : inspect(arg)))
      .join(' ');
    winston?.[type]?.(`[${tag}] ${text}`);

    // who logs the logger?
  } catch {
    fallback();
  }
}

export function initializeRollbar(token: string, codeVersion?: string) {
  if (rollbar) throw new Error('Rollbar already initialized');

  rollbar = new Rollbar({
    accessToken: token,
    captureUncaught: true,
    codeVersion,
  });
}

export function initializeWinston() {
  if (winston) throw new Error('Winston already initialized');

  winston = Winston.createLogger({
    transports: [
      new Winston.transports.Console({
        level: process.env.WINSTON_LEVEL ?? 'info',
        format: Winston.format.combine(
          Winston.format.colorize(),
          Winston.format.timestamp(),
          Winston.format.printf(
            ({ timestamp, level, message }) =>
              `${timestamp} ${level}: ${message}`,
          ),
        ),
      }),
    ],
    exitOnError: (err: any) => err.code !== 'EPIPE',
  });
}

export function consoleLog(tag: string, ...args: any[]) {
  _logWithTs('info', tag, ...args);
}

export function consoleDebug(tag: string, ...args: any[]) {
  _logWithTs('debug', tag, ...args);
}

export function consoleWarn(tag: string, ...args: any[]) {
  _logWithTs('warn', tag, ...args);
}

export function toError(thrown: unknown): Error {
  if (thrown instanceof Error) return thrown;

  return new Error(typeof thrown === 'string' ? thrown : inspect(thrown));
}

export function consoleError(tag: string, thrown: unknown, ...args: any[]) {
  const error = toError(thrown);
  // the whole stack is the key, so the same throw reached from another caller still reports
  const repeats = errorRepeatCount(`${tag}|${error.stack ?? error.message}`);

  if (repeats > 1) {
    _logWithTs('error', tag, `${error.message} (repeat ${repeats})`, ...args);
    return;
  }

  _logWithTs('error', tag, error.stack, ...args);

  rollbar?.error(error, {
    tag,
    args,
    context: currentCrashContext().slice(-CRASH_CONTEXT_SENT),
  });
}

// Rollbar sends in the background, so a process that exits right after an error would lose it
export function errorsFlush(): Promise<void> {
  return new Promise((resolve) => {
    if (!rollbar) return resolve();

    setTimeout(resolve, FLUSH_TIMEOUT_MS).unref();
    rollbar.wait(resolve);
  });
}
