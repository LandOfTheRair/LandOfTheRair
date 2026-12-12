import type { IPlayer } from '@lotr/interfaces';
import { DamageClass, MessageType, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { playerRespawnPointReset, playerStatusReset } from './playerstatus';

const state = vi.hoisted(() => ({
  log: [] as unknown[],
  effects: new Set<string>(),
  map: undefined as Record<string, unknown> | undefined,
  swim: undefined as { element: string; swimLevel: number } | undefined,
  descs: {} as Record<number, string>,
  respawn: undefined as unknown,
}));

vi.mock('./playerfov', () => ({
  playerFOVCalculate: (_: unknown, send?: boolean) =>
    state.log.push(`fov:${send}`),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: () => ({ map: state.map }),
}));
vi.mock('@lotr/characters', () => ({
  getStat: (_: unknown, stat: Stat) => (stat === Stat.STR ? 12 : 0),
  swimLevelGet: () => state.swim,
}));
vi.mock('@lotr/content', () => ({
  textGidDescriptionGet: (gid?: number) => state.descs[gid ?? -1] ?? '',
  settingGameGet: (cat: string, key: string) =>
    cat === 'map' && key === 'defaultRespawnPoint' ? state.respawn : undefined,
}));
vi.mock('@lotr/effects', () => ({
  hasEffect: (_: unknown, name: string) => state.effects.has(name),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (_: unknown, __: string, name: string, opts: unknown) =>
    state.log.push({ add: name, opts }),
  effectRemoveByName: (_: unknown, name: string) =>
    state.log.push(`remove:${name}`),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (
    _: unknown,
    msg: { message: string },
    types: MessageType[],
  ) => state.log.push({ msg: msg.message, types }),
}));

const makeMap = (over: Record<string, unknown> = {}) => ({
  getZLevelAt: () => 3,
  getFluidAt: () => 0,
  getBackgroundMusicAt: () => 'town',
  getRegionDescriptionAt: () => '',
  getInteractableAt: () => undefined,
  getDecorAt: () => undefined,
  getFoliageAt: () => false,
  getFloorAt: () => 0,
  getTerrainAt: () => 0,
  ...over,
});

const makePlayer = (over: Partial<IPlayer> = {}) =>
  ({
    map: 'Town',
    x: 1,
    y: 2,
    z: 0,
    bgmSetting: 'town',
    swimElement: 'x',
    swimLevel: 9,
    lastRegionDesc: '',
    lastTileDesc: '',
    ...over,
  }) as unknown as IPlayer;

const env = [MessageType.Environment];

const messages = () =>
  state.log.filter((x) => typeof x === 'object' && 'msg' in (x as object));

beforeEach(() => {
  state.log = [];
  state.effects = new Set();
  state.map = makeMap();
  state.swim = undefined;
  state.descs = {};
});

describe('playerStatusReset', () => {
  it('only recalculates fov without a map', () => {
    state.map = undefined;
    const player = makePlayer();
    playerStatusReset(player);
    playerStatusReset(player, { sendFOV: false });
    expect(state.log).toEqual(['fov:true', 'fov:false']);
    expect(player.z).toBe(0);
  });

  it('sets z, clears swimming and updates music', () => {
    const player = makePlayer({ bgmSetting: 'dungeon' as never });
    playerStatusReset(player, { ignoreMessages: true });
    expect(player).toMatchObject({
      z: 3,
      swimElement: '',
      swimLevel: 0,
      bgmSetting: 'town',
    });
    expect(state.log).toEqual([
      'fov:undefined',
      'remove:Swimming',
      'remove:Drowning',
    ]);

    state.map = makeMap({ getBackgroundMusicAt: () => '' });
    playerStatusReset(player, { ignoreMessages: true });
    expect(player.bgmSetting).toBe('wilderness');
  });

  it('starts swimming in water for STR seconds', () => {
    state.swim = { element: DamageClass.Water, swimLevel: 2 };
    const player = makePlayer();
    playerStatusReset(player, { ignoreMessages: true });
    expect(player).toMatchObject({
      swimElement: DamageClass.Water,
      swimLevel: 2,
    });
    expect(state.log.slice(1)).toEqual([
      { add: 'Swimming', opts: { effect: { duration: 12 } } },
    ]);
  });

  it('starts drowning in lava', () => {
    state.swim = { element: DamageClass.Fire, swimLevel: 1 };
    playerStatusReset(makePlayer(), { ignoreMessages: true });
    expect(state.log.slice(1)).toEqual([
      { add: 'Drowning', opts: { effect: { duration: -1 } } },
    ]);
  });

  it('skips swimming effects when protected or already swimming', () => {
    const check = (element: string, effect: string) => {
      state.log = [];
      state.effects = new Set([effect]);
      state.swim = { element, swimLevel: 1 };
      const player = makePlayer();
      playerStatusReset(player, { ignoreMessages: true });
      expect(state.log).toEqual(['fov:undefined']);
      expect(player.swimElement).toBe(element);
    };
    check(DamageClass.Water, 'WaterBreathing');
    check(DamageClass.Fire, 'LavaBreathing');
    check(DamageClass.Water, 'Swimming');
    check(DamageClass.Fire, 'Drowning');
    check(DamageClass.Energy, 'Nothing');
  });

  it('sends no descriptions when ignoring messages', () => {
    state.map = makeMap({ getRegionDescriptionAt: () => 'A forest.' });
    const player = makePlayer();
    playerStatusReset(player, { ignoreMessages: true });
    expect(messages()).toEqual([]);
    expect(player.lastRegionDesc).toBe('');
  });

  it('announces a new region once and clears it when left', () => {
    state.map = makeMap({ getRegionDescriptionAt: () => 'A forest.' });
    const player = makePlayer();
    playerStatusReset(player);
    playerStatusReset(player);
    expect(messages()).toEqual([{ msg: 'A forest.', types: env }]);
    expect(player.lastRegionDesc).toBe('A forest.');

    state.map = makeMap();
    playerStatusReset(player);
    expect(player.lastRegionDesc).toBe('');
  });

  it('describes the tile from the first layer that has text', () => {
    const tile = (over: Record<string, unknown>) => {
      state.log = [];
      state.map = makeMap(over);
      const player = makePlayer();
      playerStatusReset(player);
      return player.lastTileDesc;
    };
    state.descs = { 1: 'door', 2: 'decor', 3: 'water', 4: 'floor', 5: 'dirt' };
    expect(tile({ getInteractableAt: () => ({ gid: 1 }) })).toBe('door');
    expect(tile({ getDecorAt: () => ({ gid: 2 }) })).toBe('decor');
    expect(tile({ getFluidAt: () => 3 })).toBe('water');
    expect(tile({ getFoliageAt: () => true, getFloorAt: () => 4 })).toBe(
      'You are near some trees.',
    );
    expect(tile({ getFloorAt: () => 4, getTerrainAt: () => 5 })).toBe('floor');
    expect(tile({ getTerrainAt: () => 5 })).toBe('dirt');
    expect(messages()).toEqual([{ msg: 'dirt', types: env }]);
    expect(
      tile({
        getInteractableAt: () => ({ gid: 1 }),
        getDecorAt: () => ({ gid: 2 }),
      }),
    ).toBe('door');
  });

  it('does not repeat a tile description or send one with a new region', () => {
    state.descs = { 5: 'dirt' };
    state.map = makeMap({ getTerrainAt: () => 5 });
    const player = makePlayer();
    playerStatusReset(player);
    playerStatusReset(player);
    expect(messages()).toEqual([{ msg: 'dirt', types: env }]);

    state.log = [];
    state.map = makeMap({
      getTerrainAt: () => 5,
      getRegionDescriptionAt: () => 'A cave.',
    });
    const fresh = makePlayer();
    playerStatusReset(fresh);
    expect(messages()).toEqual([{ msg: 'A cave.', types: env }]);
    expect(fresh.lastTileDesc).toBe('');
  });
});

describe('playerRespawnPointReset', () => {
  it('uses the configured default or Rylt', () => {
    const player = makePlayer();
    playerRespawnPointReset(player);
    expect(player.respawnPoint).toEqual({ map: 'Rylt', x: 68, y: 13 });

    state.respawn = { map: 'Yzalt', x: 1, y: 2 };
    playerRespawnPointReset(player);
    expect(player.respawnPoint).toEqual({ map: 'Yzalt', x: 1, y: 2 });
    state.respawn = undefined;
  });
});
