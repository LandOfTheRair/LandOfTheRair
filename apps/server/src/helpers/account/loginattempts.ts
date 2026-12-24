import { attemptsPrune, attemptTry, type AttemptLog } from '@lotr/shared';

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 60_000;

const attempts: AttemptLog = new Map();

// keyed by both, so guesses from one address can't lock an account for everyone else
const keyOf = (ip: string, username: string) => `${ip}:${username}`;

export function loginAttemptTry(ip: string, username: string): boolean {
  const now = Date.now();
  attemptsPrune(attempts, now);

  return attemptTry(
    attempts,
    keyOf(ip, username),
    MAX_ATTEMPTS,
    WINDOW_MS,
    now,
  );
}

export function loginAttemptsClear(ip: string, username: string): void {
  attempts.delete(keyOf(ip, username));
}
