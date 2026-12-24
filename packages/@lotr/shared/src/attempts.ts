export interface AttemptWindow {
  count: number;
  resetsAt: number;
}

export type AttemptLog = Map<string, AttemptWindow>;

// false once a key has used every attempt of its current window
export function attemptTry(
  log: AttemptLog,
  key: string,
  max: number,
  windowMs: number,
  now: number,
): boolean {
  const current = log.get(key);
  if (!current || now >= current.resetsAt) {
    log.set(key, { count: 1, resetsAt: now + windowMs });
    return true;
  }

  if (current.count >= max) return false;

  current.count++;
  return true;
}

export function attemptsPrune(log: AttemptLog, now: number): void {
  log.forEach((window, key) => {
    if (now >= window.resetsAt) log.delete(key);
  });
}
