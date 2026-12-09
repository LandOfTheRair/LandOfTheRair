import type { INPC } from '@lotr/interfaces';
import { Currency, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { npcAddAttribute, npcMakeElite } from './npcbuffs';

const mocks = vi.hoisted(() => ({
  settings: {} as Record<string, number>,
  statGain: vi.fn(),
  effectAdd: vi.fn(),
}));

vi.mock('@lotr/content', () => ({
  coreAttributeStats: () => [
    {
      attribute: 'Fiery',
      stats: [
        { stat: 'str', boost: 3 },
        { stat: 'hp', boost: 50 },
      ],
      effects: [
        { name: 'Burning', extra: { potency: 5 } },
        { name: 'Glowing' },
      ],
    },
  ],
  settingGameGet: (_cat: string, key: string) => mocks.settings[key],
}));

vi.mock('@lotr/characters', () => ({
  characterPermanentStatGain: mocks.statGain,
  getBaseStat: (_npc: INPC, stat: Stat) => (stat === Stat.STR ? 31 : 11),
}));

vi.mock('@lotr/effects-engine', () => ({ effectAdd: mocks.effectAdd }));

const makeBuffNPC = (level = 20): INPC =>
  ({
    name: 'goblin',
    level,
    skillOnKill: 3,
    giveXp: { min: 10, max: 20 },
    currency: { [Currency.Gold]: 100 },
  }) as unknown as INPC;

describe('npcAddAttribute', () => {
  beforeEach(() => {
    mocks.settings = {};
    vi.clearAllMocks();
  });

  it('prefixes the name and scales level, skill and xp by the default 2', () => {
    const npc = makeBuffNPC();
    npcAddAttribute(npc);
    expect(npc.name).toBe('Fiery goblin');
    expect([npc.level, npc.skillOnKill, npc.giveXp]).toEqual([
      22,
      6,
      { min: 20, max: 40 },
    ]);
  });

  it('uses the configured multiplier', () => {
    mocks.settings.attrMult = 3;
    const npc = makeBuffNPC();
    npcAddAttribute(npc);
    expect([npc.level, npc.skillOnKill]).toEqual([23, 9]);
  });

  it('gains each stat and adds each effect permanently', () => {
    const npc = makeBuffNPC();
    npcAddAttribute(npc);
    expect(mocks.statGain.mock.calls).toEqual([
      [npc, 'str', 3],
      [npc, 'hp', 50],
    ]);
    expect(mocks.effectAdd.mock.calls).toEqual([
      [npc, '', 'Burning', { effect: { extra: { potency: 5 }, duration: -1 } }],
      [npc, '', 'Glowing', { effect: { extra: {}, duration: -1 } }],
    ]);
  });
});

describe('npcMakeElite', () => {
  beforeEach(() => {
    mocks.settings = {};
    vi.clearAllMocks();
  });

  it('prefixes the name and scales by the defaults', () => {
    const npc = makeBuffNPC(20);
    npcMakeElite(npc);
    expect(npc.name).toBe('elite goblin');
    expect(npc.level).toBe(22);
    expect([npc.skillOnKill, npc.giveXp]).toEqual([12, { min: 40, max: 80 }]);
    expect(npc.currency[Currency.Gold]).toBe(400);
  });

  it('gains at least one level and treats missing gold as 0', () => {
    const npc = makeBuffNPC(5);
    npc.currency = {};
    npcMakeElite(npc);
    expect(npc.level).toBe(6);
    expect(npc.currency[Currency.Gold]).toBe(0);
  });

  it('uses the configured divisor and multiplier', () => {
    mocks.settings.eliteLevelBonusDivisor = 5;
    mocks.settings.eliteMult = 2;
    const npc = makeBuffNPC(27);
    npcMakeElite(npc);
    expect([npc.level, npc.skillOnKill]).toEqual([32, 6]);
  });

  it('buffs every core stat by a third of its base, rounded', () => {
    const npc = makeBuffNPC();
    npcMakeElite(npc);
    const gains = mocks.statGain.mock.calls.map(([, stat, amt]) => [stat, amt]);
    expect(gains).toEqual(
      [
        Stat.STR,
        Stat.AGI,
        Stat.DEX,
        Stat.INT,
        Stat.WIS,
        Stat.WIL,
        Stat.CON,
        Stat.CHA,
        Stat.LUK,
        Stat.HP,
        Stat.MP,
        Stat.HPRegen,
        Stat.MPRegen,
      ].map((s) => [s, s === Stat.STR ? 10 : 4]),
    );
  });
});
