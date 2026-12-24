const WINDOW_MS = 60_000;
const MAX_TRACKED = 500;

interface IRepeat {
  windowStart: number;
  count: number;
}

const repeats = new Map<string, IRepeat>();

function pruneExpired(now: number): void {
  repeats.forEach((repeat, key) => {
    if (now - repeat.windowStart >= WINDOW_MS) repeats.delete(key);
  });

  if (repeats.size >= MAX_TRACKED) repeats.clear();
}

// how many times this error has been seen in the current window, 1 meaning it is new
export function errorRepeatCount(key: string, now = Date.now()): number {
  const repeat = repeats.get(key);
  if (repeat && now - repeat.windowStart < WINDOW_MS) {
    repeat.count++;
    return repeat.count;
  }

  if (repeats.size >= MAX_TRACKED) pruneExpired(now);

  repeats.set(key, { windowStart: now, count: 1 });
  return 1;
}

export function errorRepeatReset(): void {
  repeats.clear();
}
