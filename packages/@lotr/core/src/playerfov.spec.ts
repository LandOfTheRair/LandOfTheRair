import type { IPlayer } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';

const calls = vi.hoisted(() => [] as string[]);

vi.mock('@lotr/visibility', () => ({
  visibilityCalculateFOV: () => calls.push('calculate'),
}));

vi.mock('@lotr/transmission', () => ({
  transmissionFOVPatchSend: () => calls.push('send'),
}));

import { playerFOVCalculate } from './playerfov';

describe('playerFOVCalculate', () => {
  it('calculates then sends, and skips the send when asked', () => {
    const player = {} as IPlayer;

    playerFOVCalculate(player, false);
    expect(calls).toEqual(['calculate']);

    playerFOVCalculate(player);
    expect(calls).toEqual(['calculate', 'calculate', 'send']);
  });
});
