import type { ICharacter, INPC, ISimpleItem } from '@lotr/interfaces';
import { Currency, Direction } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  players: new Set<string>(),
  achievements: {} as Record<string, { name: string }>,
  npcs: {} as Record<string, object>,
  luck: {} as Record<string, number>,
  mapState: undefined as Record<string, unknown> | undefined,
  calls: [] as unknown[][],
  ai: { death: (...args: unknown[]) => state.calls.push(['death', ...args]) },
}));

const log =
  (name: string) =>
  (...args: unknown[]) =>
    state.calls.push([name, ...args]);

vi.mock('@lotr/characters', () => ({
  isPlayer: (char: ICharacter) => state.players.has(char.uuid),
  oneToLUK: (char: ICharacter) => state.luck[char.uuid] ?? 0,
  achievementEarn: (...args: unknown[]) =>
    state.calls.push(['achievement', ...args]),
}));
vi.mock('@lotr/content', () => ({
  achievementGetRelatedNPC: (npcId: string) => state.achievements[npcId],
  itemCreateGold: (value: number) => ({ name: 'gold', value }),
  npcGet: (npcId: string) => state.npcs[npcId],
}));
vi.mock('@lotr/effects-engine', () => ({
  effectsClearForDeath: (...args: unknown[]) =>
    state.calls.push(['clear', ...args]),
}));
vi.mock('@lotr/world', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  worldGetMapAndState: (map: string) => ({
    state: map === 'Town' ? state.mapState : undefined,
  }),
  worldEventTrackNPCKill: (...args: unknown[]) =>
    state.calls.push(['track', ...args]),
}));
vi.mock('./agro', () => ({
  agroForgetCharacter: (c: ICharacter) => state.calls.push(['forget', c.uuid]),
}));
vi.mock('./loot', () => ({
  lootNPCGet: (npc: INPC, bonus: number) => {
    state.calls.push(['loot', npc.uuid, bonus]);
    return [{ name: 'rolled' }];
  },
}));

import { npcDie, npcDieFake } from './npcdeath';

const makeNPC = (extra: object = {}) =>
  ({
    uuid: 'npc',
    npcId: 'Orc',
    map: 'Town',
    x: 3,
    y: 4,
    level: 7,
    hp: { current: 5 },
    dir: Direction.South,
    items: { sack: { items: [] } },
    ...extra,
  }) as unknown as INPC;

const makeCorpse = () => ({ name: 'corpse', mods: {} }) as ISimpleItem;

const makeMapState = () => ({
  getNPCSpawner: (uuid: string) => ({
    getNPCAI: (aiUUID: string) => (uuid === aiUUID ? state.ai : undefined),
  }),
  getAllPlayersInRange: (_char: ICharacter, range: number) =>
    range === 4 ? [{ uuid: 'p1' }, { uuid: 'p2' }] : [],
  addItemToGround: log('ground'),
  addItemsToGround: log('groundMany'),
});

const callsNamed = (name: string) => state.calls.filter((x) => x[0] === name);

beforeEach(() => {
  state.players = new Set();
  state.achievements = {};
  state.npcs = {};
  state.luck = {};
  state.mapState = makeMapState();
  state.calls = [];
});

describe('npcDie', () => {
  it('runs the ai death, tracks the kill and drops loot on the ground', () => {
    const npc = makeNPC();
    const killer = { uuid: 'k' } as ICharacter;
    state.luck = { k: 3 };
    npcDie(npc, undefined, killer);
    expect(state.calls).toEqual([
      ['death', killer],
      ['forget', 'npc'],
      ['track', 'Orc'],
      ['loot', 'npc', 3],
      ['groundMany', 3, 4, [{ name: 'rolled' }]],
    ]);
  });

  it('gives no luck bonus without a killer', () => {
    npcDie(makeNPC());
    expect(callsNamed('loot')).toEqual([['loot', 'npc', 0]]);
    expect(callsNamed('death')).toEqual([['death', undefined]]);
  });

  it('earns the related achievement only for player killers', () => {
    state.achievements = {
      Orc: { name: 'Orc Slayer' },
      '': { name: 'Blank' },
    };
    const player = { uuid: 'p' } as ICharacter;
    const npcKiller = { uuid: 'n' } as ICharacter;
    state.players.add('p');
    npcDie(makeNPC(), undefined, npcKiller);
    npcDie(makeNPC());
    npcDie(makeNPC({ npcId: '' }), undefined, player);
    expect(callsNamed('achievement')).toEqual([]);
    npcDie(makeNPC(), undefined, player);
    expect(callsNamed('achievement')).toEqual([
      ['achievement', player, 'Orc Slayer'],
    ]);
    state.achievements = {};
    npcDie(makeNPC(), undefined, player);
    expect(callsNamed('achievement')).toHaveLength(1);
  });

  it('drops gold, then the sack, then rolled loot', () => {
    const sackItem = { name: 'sacked' };
    const npc = makeNPC({
      currency: { [Currency.Gold]: 25 },
      items: { sack: { items: [sackItem] } },
    });
    npcDie(npc);
    expect(callsNamed('groundMany')).toEqual([
      [
        'groundMany',
        3,
        4,
        [{ name: 'gold', value: 25 }, sackItem, { name: 'rolled' }],
      ],
    ]);
  });

  it('skips gold when there is none', () => {
    npcDie(makeNPC({ currency: { [Currency.Gold]: 0 } }));
    expect(callsNamed('groundMany')[0]![3]).toEqual([{ name: 'rolled' }]);
  });

  it('drops nothing when items are disabled or the map is gone', () => {
    npcDie(makeNPC({ noItemDrop: true }));
    expect(callsNamed('loot')).toEqual([]);
    expect(callsNamed('track')).toHaveLength(1);
    state.mapState = undefined;
    npcDie(makeNPC());
    expect(callsNamed('loot')).toEqual([]);
    expect(callsNamed('track')).toHaveLength(2);
  });

  it('fills the corpse and puts it on the ground', () => {
    state.npcs = { Orc: { tanSkillRequired: 9, level: 12 } };
    const corpse = makeCorpse();
    npcDie(makeNPC({ tansFor: 'Leather' }), corpse);
    expect(corpse.mods).toEqual({
      corpseLevel: 9,
      searchItems: [{ name: 'rolled' }],
      tansFor: 'Leather',
      playersHeardDeath: ['p1', 'p2'],
    });
    expect(callsNamed('ground')).toEqual([['ground', 3, 4, corpse]]);
    expect(callsNamed('groundMany')).toEqual([]);
  });

  it('falls back through the corpse level sources', () => {
    state.npcs = { Orc: { level: 12 }, Rat: {} };
    const orcCorpse = makeCorpse();
    npcDie(makeNPC(), orcCorpse);
    expect(orcCorpse.mods.corpseLevel).toBe(12);
    const ratCorpse = makeCorpse();
    npcDie(makeNPC({ npcId: 'Rat' }), ratCorpse);
    expect(ratCorpse.mods.corpseLevel).toBe(7);
    const greenCorpse = makeCorpse();
    npcDie(makeNPC({ npcId: '' }), greenCorpse);
    expect(greenCorpse.mods.corpseLevel).toBeUndefined();
    expect(greenCorpse.mods.tansFor).toBe('');
  });
});

describe('npcDieFake', () => {
  it('kills the npc without drops', () => {
    const npc = makeNPC();
    npcDieFake(npc);
    expect(npc.hp.current).toBe(-1);
    expect(npc.dir).toBe(Direction.Center);
    expect(npc.noItemDrop).toBe(true);
    expect(npc.noCorpseDrop).toBe(true);
    expect(state.calls).toEqual([
      ['clear', npc],
      ['death', undefined],
      ['forget', 'npc'],
      ['track', 'Orc'],
    ]);
  });
});
