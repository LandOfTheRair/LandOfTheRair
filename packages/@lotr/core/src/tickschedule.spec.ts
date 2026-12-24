import { describe, expect, it } from 'vitest';
import { tickNextAt } from './tickschedule';

describe('tickNextAt', () => {
  it('keeps the interval from the last due time, whatever the tick took', () => {
    expect(tickNextAt(1000, 1005, 100)).toBe(1100);
    expect(tickNextAt(1000, 1090, 100)).toBe(1100);
  });

  it('runs the next tick at once after a tick that overran', () => {
    expect(tickNextAt(1000, 1250, 100)).toBe(1250);
  });

  it('does not catch up on the ticks a stall missed', () => {
    const next = tickNextAt(1000, 5000, 100);
    expect(tickNextAt(next, 5010, 100)).toBe(5100);
  });
});
