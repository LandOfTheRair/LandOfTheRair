import type { IServerGame } from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mapScriptsRegisterAll } from './index';

const t = vi.hoisted(() => ({
  scripts: {} as Record<string, any>,
  map: {} as any,
  state: {} as any,
  use: vi.fn(),
  effectAdd: vi.fn(),
  npcDieFake: vi.fn(),
}));

vi.mock('../commandregistry', () => ({
  commandRegistryGet: (name: string) => ({
    use: (...args: unknown[]) => t.use(name, ...args),
  }),
}));
vi.mock('../npcdeath', () => ({ npcDieFake: t.npcDieFake }));
vi.mock('./run', () => ({}));
vi.mock('@lotr/effects-engine', () => ({ effectAdd: t.effectAdd }));
vi.mock('@lotr/messages', () => ({ messageSendSimple: vi.fn() }));
vi.mock('@lotr/world', () => ({
  worldMapScriptAdd: (script: any) => (t.scripts[script.name] = script),
  worldGetMapAndState: (name: string) =>
    name === t.map.name ? { map: t.map, state: t.state } : {},
}));

const game = {} as IServerGame;

beforeEach(() => {
  vi.clearAllMocks();
  t.scripts = {};
  mapScriptsRegisterAll();
});

it('registers the code scripts under their map name', () => {
  expect(Object.keys(t.scripts)).toEqual(['RisanMines']);
});

describe('RisanMines', () => {
  const trigger = { x: 1, y: 2, map: 'RisanMines' };

  const fire = (tile: typeof trigger) =>
    t.scripts.RisanMines.handleEvent(game, 'on:crazedmist', { trigger: tile });

  beforeEach(() => {
    t.map = { name: 'RisanMines' };
    t.state = { getAllInRange: () => [] };
  });

  it('casts fire mist from each vent once every five seconds', () => {
    vi.useFakeTimers();
    const other = { ...trigger, x: 9 };

    fire(trigger);
    fire(trigger);
    expect(t.use.mock.calls).toEqual([
      [
        'FireMist',
        trigger,
        trigger,
        { overrideEffect: { range: 1, name: 'FireMist', potency: 350 } },
        trigger,
      ],
    ]);

    fire(other);
    expect(t.use).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(4999);
    fire(trigger);
    expect(t.use).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(1);
    fire(trigger);
    expect(t.use).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });

  it('turns miners near the vent into crazed miners', () => {
    const miner = {
      npcId: 'Risan Miner',
      uuid: 'miner',
      x: 3,
      y: 4,
      items: {
        equipment: {
          [ItemSlot.LeftHand]: 'Torch',
          [ItemSlot.RightHand]: 'Pickaxe',
        },
      },
    };
    const forceSpawnNPC = vi.fn();
    t.state = {
      getAllInRange: (_: unknown, range: number) =>
        range === 1 ? [trigger, miner] : [],
      getNPCSpawner: (uuid: string) =>
        uuid === 'miner' ? { forceSpawnNPC } : undefined,
    };

    fire(trigger);

    expect(t.effectAdd.mock.calls).toEqual([
      [trigger, '', 'MinerFever'],
      [miner, '', 'MinerFever'],
    ]);
    expect(t.npcDieFake).toHaveBeenCalledExactlyOnceWith(miner);

    const { createCallback, ...spawn } = forceSpawnNPC.mock.calls[0]![0];
    expect(spawn).toEqual({
      npcId: 'Risan Crazed Miner',
      spawnLoc: { x: 3, y: 4 },
    });

    const spawned = { items: { equipment: {} } };
    createCallback(spawned);
    expect(spawned.items.equipment).toEqual({
      [ItemSlot.LeftHand]: 'Torch',
      [ItemSlot.RightHand]: 'Pickaxe',
    });
  });
});
