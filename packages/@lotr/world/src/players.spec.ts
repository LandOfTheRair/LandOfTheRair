import type { IPlayer } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import {
  worldPlayerAdd,
  worldPlayerCount,
  worldPlayerGet,
  worldPlayerMapGet,
  worldPlayerMapRemove,
  worldPlayerMapSet,
  worldPlayerRemove,
  worldPlayersAll,
  worldPlayersInMap,
} from './worldstate';

const player = (username: string) => ({ username }) as IPlayer;

describe('world player registries', () => {
  it('tracks online players by username', () => {
    const a = player('a');
    const b = player('b');
    worldPlayerAdd(a);
    worldPlayerAdd(b);

    expect(worldPlayerGet('a')).toBe(a);
    expect(worldPlayersAll()).toEqual([a, b]);
    expect(worldPlayerCount()).toBe(2);

    worldPlayerRemove('a');
    expect(worldPlayerGet('a')).toBeUndefined();
    expect(worldPlayerCount()).toBe(1);
    worldPlayerRemove('b');
  });

  it('tracks which map each player is in', () => {
    const a = player('a');
    const b = player('b');
    const c = player('c');
    [a, b, c].forEach(worldPlayerAdd);
    worldPlayerMapSet('a', 'Town');
    worldPlayerMapSet('b', 'Cave');
    worldPlayerMapSet('c', 'Town');

    expect(worldPlayerMapGet('b')).toBe('Cave');
    expect(worldPlayersInMap('Town')).toEqual([a, c]);

    worldPlayerMapRemove('a');
    expect(worldPlayerMapGet('a')).toBeUndefined();
    expect(worldPlayersInMap('Town')).toEqual([c]);
    expect(worldPlayersInMap('Nowhere')).toEqual([]);
  });
});
