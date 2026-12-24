// when the next tick is due. a tick that ran past its slot is not made up for, so a stall can't become a burst of ticks
export function tickNextAt(
  previousTickAt: number,
  now: number,
  intervalMs: number,
): number {
  return Math.max(previousTickAt + intervalMs, now);
}
