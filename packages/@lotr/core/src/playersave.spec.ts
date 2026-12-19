import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Player } from '@lotr/db';
import { playerSave, playerSaveAll } from './playersave';

const t = vi.hoisted(() => ({
  log: [] as unknown[][],
  players: [] as { name: string }[],
}));

vi.mock('@lotr/world', () => ({ worldPlayersAll: () => t.players }));
vi.mock('@lotr/characters', () => ({
  syncBaseStatistics: (p: { name: string }) => t.log.push(['sync', p.name]),
}));
vi.mock('@lotr/db', () => ({
  dbPlayerSaveReformat: (p: { name: string }) =>
    t.log.push(['reformat', p.name]),
  dbPlayerSave: async (p: { name: string }) => {
    t.log.push(['saveOne', p.name]);
  },
  dbPlayersSave: async (ps: { name: string }[]) => {
    t.log.push(['save', ps.map((x) => x.name)]);
    return 'result';
  },
}));

beforeEach(() => {
  t.log = [];
});

it('playerSave prepares the player, then saves it', async () => {
  await playerSave({ name: 'a' } as Player);
  expect(t.log).toEqual([
    ['reformat', 'a'],
    ['sync', 'a'],
    ['saveOne', 'a'],
  ]);
});

describe('playerSaveAll', () => {
  it('does nothing with no players online', async () => {
    t.players = [];
    await playerSaveAll();
    expect(t.log).toEqual([]);
  });

  it('prepares every player synchronously, then saves them together', async () => {
    t.players = [{ name: 'a' }, { name: 'b' }];
    const done = playerSaveAll();
    expect(t.log).toEqual([
      ['reformat', 'a'],
      ['sync', 'a'],
      ['reformat', 'b'],
      ['sync', 'b'],
      ['save', ['a', 'b']],
    ]);
    expect(await done).toBeUndefined();
  });
});
