import type { IPlayer, IPlayerState } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import {
  worldPlayerStateGet,
  worldPlayerStateRemove,
  worldPlayerStateSet,
} from './playerstates';

const makePlayer = (username: string) => ({ username }) as IPlayer;

describe('world player states', () => {
  it('stores, finds and removes a state by username', () => {
    const state = {} as IPlayerState;
    const other = {} as IPlayerState;
    worldPlayerStateSet('a', state);
    worldPlayerStateSet('b', other);
    expect(worldPlayerStateGet(makePlayer('a'))).toBe(state);
    expect(worldPlayerStateGet(makePlayer('b'))).toBe(other);
    expect(worldPlayerStateGet(makePlayer('c'))).toBeUndefined();
    worldPlayerStateRemove('a');
    expect(worldPlayerStateGet(makePlayer('a'))).toBeUndefined();
    expect(worldPlayerStateGet(makePlayer('b'))).toBe(other);
  });

  it('returns nothing without a player', () => {
    expect(
      worldPlayerStateGet(undefined as unknown as IPlayer),
    ).toBeUndefined();
  });
});
