import { beforeEach, describe, expect, it, vi } from 'vitest';

const triggerAndSendUpdateWithFOV = vi.fn();

vi.mock('@lotr/world', () => ({
  worldGetMapAndState: () => ({ state: { triggerAndSendUpdateWithFOV } }),
}));

import {
  darknessCheckAll,
  darknessCreate,
  darknessCreateLight,
  darknessIsDarkAt,
  darknessRemove,
} from './darkness';

describe('darkness', () => {
  beforeEach(() => {
    vi.useRealTimers();
    triggerAndSendUpdateWithFOV.mockClear();
    darknessRemove('Test', 5, 5, 3, 0);
    triggerAndSendUpdateWithFOV.mockClear();
  });

  it('should update each darkened tile', () => {
    darknessCreate('Test', 5, 5, 1, Date.now() + 10000);

    const updated = triggerAndSendUpdateWithFOV.mock.calls.map(
      ([x, y]) => `${x},${y}`,
    );
    expect(new Set(updated).size).toBe(9);
    expect(updated).toContain('4,4');
    expect(updated).toContain('6,6');
  });

  it('should darken over an expired light', () => {
    vi.useFakeTimers();
    darknessCreateLight('Test', 5, 5, Date.now() + 1000);

    vi.advanceTimersByTime(2000);
    darknessCheckAll();

    darknessCreate('Test', 5, 5, 0, Date.now() + 10000);
    expect(darknessIsDarkAt('Test', 5, 5)).toBe(true);
    expect(triggerAndSendUpdateWithFOV).toHaveBeenCalledTimes(1);
  });

  it('should not darken over an active light', () => {
    darknessCreateLight('Test', 5, 5, Date.now() + 10000);
    darknessCreate('Test', 5, 5, 0, Date.now() + 10000);

    expect(darknessIsDarkAt('Test', 5, 5)).toBe(false);
  });
});
