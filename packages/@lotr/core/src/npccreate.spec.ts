import type { INPC, INPCDefinition, IServerGame } from '@lotr/interfaces';
import {
  Alignment,
  Allegiance,
  BaseClass,
  BehaviorType,
  Currency,
  Hostility,
  ItemSlot,
  LearnedSpell,
  MonsterClass,
  Skill,
  Stat,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { npcBehaviorAdd } from './airegistry';
import {
  npcCreateFromDefinition,
  npcCreateFromId,
  npcNameGet,
} from './npccreate';

const n = vi.hoisted(() => ({
  log: [] as unknown[],
  rolls: [] as boolean[],
  rollY: true,
  randomMax: true,
  items: {} as Record<string, object>,
  npcs: {} as Record<string, object>,
  settings: {} as Record<string, number>,
  challenge: {} as any,
  actions: [] as Array<{ messages: string[]; shouldContinue: boolean }>,
  commands: {} as Record<string, (args: unknown) => unknown>,
  created: [] as string[],
  chosen: 0,
}));

vi.mock('lodash', async (orig) => {
  const actual = (await orig<{ default: object }>()).default;
  return {
    ...actual,
    random: (a: number, b: number) => (n.randomMax ? b : a),
    sample: (arr: unknown[]) => arr[arr.length - 1],
  };
});
vi.mock('uuid/v4', () => ({ default: () => 'new-uuid' }));
vi.mock('fantastical', () => ({
  species: new Proxy(
    {},
    { get: (_, race: string) => (gender?: string) => `${race}:${gender}` },
  ),
}));
vi.mock('muud', () => ({
  Parser: class {
    addCommand(keyword: string) {
      const cmd = {
        setSyntax: () => cmd,
        setLogic: (fn: (args: unknown) => unknown) => {
          n.commands[keyword] = fn;
          return cmd;
        },
      };
      return cmd;
    }
  },
}));
vi.mock('@lotr/content', () => ({
  coreChallenge: () => n.challenge,
  coreNPCNames: () => ['Zed', 'Yan'],
  itemGet: (name: string) => n.items[name],
  npcGet: (id: string) => n.npcs[id],
  settingGameGet: (cat: string, key: string) => n.settings[`${cat}.${key}`],
  settingGetMaxLevel: () => 50,
  itemCreate: (name: string) => {
    n.created.push(name);
    return name ? { name } : undefined;
  },
}));
vi.mock('@lotr/characters', () => ({
  healToFull: () => n.log.push('heal'),
  manaToFull: () => n.log.push('mana'),
  characterPermanentStatGain: (c: INPC, stat: Stat, value: number) => {
    c.stats[stat] = (c.stats[stat] ?? 0) + value;
  },
}));
vi.mock('@lotr/exp', () => ({
  calculateSkillXPRequiredForLevel: (level: number) => level * 100,
}));
vi.mock('@lotr/rng', () => ({
  rollInOneHundred: (x: number) => {
    n.log.push(`roll:${x}`);
    return n.rolls.shift() ?? false;
  },
  rollInY: (x: number, y: number) => {
    n.log.push(`rollY:${x}/${y}`);
    return n.rollY;
  },
  rngLootChooseWithReplacement: (choices: Array<{ result: string }>) => {
    n.chosen++;
    return [choices[0]?.result];
  },
}));
vi.mock('@lotr/inventory', () => ({
  inventoryAddItemToSack: (_: unknown, item: { name: string }) =>
    n.log.push(`sack:${item.name}`),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (...args: unknown[]) => n.log.push({ effect: args.slice(1) }),
}));
vi.mock('@lotr/equipment', () => ({
  characterRecalculateEverything: () => n.log.push('recalc'),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({
    state: {
      triggerNPCUpdateInRadius: (x: number, y: number) =>
        n.log.push(`update:${map}:${x},${y}`),
    },
  }),
}));
vi.mock('./movement', () => ({
  movementFaceTowards: (npc: INPC, target: { uuid: string }) =>
    n.log.push(`face:${target.uuid}`),
}));
vi.mock('./trickortreat', () => ({
  trickOrTreat: () => n.log.push('trickortreat'),
}));
npcBehaviorAdd(
  BehaviorType.Crier,
  class {
    init(...args: unknown[]) {
      n.log.push({ init: args });
    }

    tick() {}
  },
);

vi.mock('./dialogaction', () => ({
  dialogActionHandle: (action: string, npc: INPC, player: { uuid: string }) => {
    n.log.push(`action:${action}:${player.uuid}`);
    return n.actions.shift();
  },
}));

const game = {} as unknown as IServerGame;

const def = (extra: object = {}) =>
  ({ npcId: 'Goblin', name: 'Gob', sprite: 3, ...extra }) as INPCDefinition;
const create = (extra: object = {}) =>
  npcCreateFromDefinition(game, def(extra));

const stats = (value: number) =>
  Object.fromEntries(Object.values(Stat).map((s) => [s, value]));

beforeEach(() => {
  n.log = [];
  n.rolls = [];
  n.rollY = true;
  n.randomMax = true;
  n.items = {};
  n.npcs = {};
  n.settings = {};
  n.actions = [];
  n.commands = {};
  n.created = [];
  n.chosen = 0;
  n.challenge = {
    global: {
      cr: {},
      stats: {
        allStats: { 5: 10 },
        allSkills: { 5: 4 },
        otherStats: {},
        giveXp: { 5: { min: 100, max: 200 } },
        gold: { 5: { min: 10, max: 20 } },
        hp: { 5: { min: 50, max: 60 } },
      },
    },
    byClass: {},
    byType: {},
  };
});

describe('npcNameGet', () => {
  it('uses a static name or picks from a list', () => {
    expect(npcNameGet(def())).toBe('Gob');

    n.rolls = [true];
    expect(npcNameGet(def({ name: ['A', 'B'] }))).toBe('A');
    expect(n.log).toEqual(['roll:99']);

    n.rolls = [false];
    expect(npcNameGet(def({ name: ['A', 'B'] }))).toBe('B');
    expect(npcNameGet(def({ name: [] }))).toBe('unknown');
  });

  it('generates names by monster class, then allegiance', () => {
    const name = (extra: object) =>
      npcNameGet(def({ name: undefined, ...extra }));
    expect(name({ monsterClass: MonsterClass.Dragon })).toBe('dragon:female');
    expect(name({ monsterClass: MonsterClass.Beast })).toBe('ogre:undefined');
    expect(name({ monsterClass: MonsterClass.Undead })).toBe('human:undefined');
    expect(name({ allegiance: Allegiance.Pirates })).toBe('dwarf:female');
    expect(name({ allegiance: Allegiance.Royalty })).toBe('highelf:female');
    expect(name({ allegiance: Allegiance.Townsfolk })).toBe('human:undefined');
    expect(name({ allegiance: Allegiance.Underground })).toBe(
      'cavePerson:female',
    );
    expect(name({ allegiance: Allegiance.Wilderness })).toBe('fairy:female');
    expect(name({ allegiance: Allegiance.Adventurers })).toBe('gnome:female');

    n.log = [];
    expect(name({})).toBe('human:undefined');
    expect(n.log).toEqual(['roll:1']);

    n.rolls = [true];
    expect(name({})).toBe('Yan');
  });
});

describe('npcCreateFromId', () => {
  it('throws for an unknown npc and creates a known one', () => {
    expect(() => npcCreateFromId(game, 'Nope')).toThrow(
      'NPC Nope does not exist and cannot be created.',
    );

    n.npcs['Goblin'] = def();
    expect(npcCreateFromId(game, 'Goblin').npcId).toBe('Goblin');
  });
});

describe('npcCreateFromDefinition', () => {
  it('fills defaults', () => {
    const npc = create({ level: 5 });
    expect(npc).toMatchObject({
      uuid: 'new-uuid',
      name: 'Gob',
      npcId: 'Goblin',
      sprite: 3,
      affiliation: '',
      allegiance: Allegiance.Enemy,
      alignment: Alignment.Evil,
      hostility: Hostility.OnHit,
      noCorpseDrop: false,
      noItemDrop: false,
      drops: [],
      copyDrops: [],
      dropPool: undefined,
      triggers: {},
      aquaticOnly: false,
      baseClass: BaseClass.Traveller,
      maxWanderRandomlyDistance: 0,
      tansFor: '',
      level: 5,
      giveXp: { min: 1, max: 100 },
      usableSkills: [{ result: 'Attack', chance: 1 }],
      traitLevels: {},
    });
    expect(npc.learnedSpells).toEqual({ attack: LearnedSpell.FromTraits });
    expect(n.log.slice(-4)).toEqual(['recalc', 'heal', 'mana', 'trickortreat']);
  });

  it('copies definition values', () => {
    const drops = [{ result: 'Gold', chance: 1 }];
    const npc = create({
      affiliation: 'Clan',
      allegiance: Allegiance.Pirates,
      alignment: Alignment.Good,
      hostility: Hostility.Always,
      noCorpseDrop: true,
      noItemDrop: true,
      drops,
      copyDrops: ['x'],
      dropPool: { a: 1 },
      triggers: { t: 1 },
      aquaticOnly: true,
      baseClass: BaseClass.Mage,
      maxWanderRandomlyDistance: 4,
      tansFor: 'Fur',
      allegianceReputation: { Pirates: 5 },
      repMod: [{ allegiance: 'Pirates', delta: 1 }],
      monsterGroup: 'Gobs',
      skillOnKill: 2,
      traitLevels: { Foo: 1 },
    });
    expect(npc).toMatchObject({
      affiliation: 'Clan',
      allegiance: Allegiance.Pirates,
      alignment: Alignment.Good,
      hostility: Hostility.Always,
      noCorpseDrop: true,
      noItemDrop: true,
      drops,
      copyDrops: ['x'],
      dropPool: { a: 1 },
      triggers: { t: 1 },
      aquaticOnly: true,
      baseClass: BaseClass.Mage,
      maxWanderRandomlyDistance: 4,
      tansFor: 'Fur',
      allegianceReputation: { Pirates: 5 },
      allegianceMods: [{ allegiance: 'Pirates', delta: 1 }],
      monsterGroup: 'Gobs',
      skillOnKill: 2,
      traitLevels: { Foo: 1 },
    });
    expect(npc.drops).not.toBe(drops);
  });

  it('copies the reputation of a frozen definition', () => {
    const allegianceReputation = Object.freeze({ Pirates: 5 });
    const npc = create({ allegianceReputation });
    npc.allegianceReputation.Enemy = -5;
    expect(npc.allegianceReputation).toEqual({ Pirates: 5, Enemy: -5 });
    expect(
      create({ allegianceReputation: undefined }).allegianceReputation,
    ).toEqual({});
  });

  it('chooses sprites', () => {
    expect(create({ sprite: [1, 2] }).sprite).toBe(2);
    expect(create({ sprite: [] }).sprite).toBe(0);
    expect(create({ sprite: undefined }).sprite).toBe(0);
  });

  it('fuzzes levels above the minimum', () => {
    expect(create({ level: 10 }).level).toBe(10);
    expect(create({ level: 11 }).level).toBe(13);
    n.randomMax = false;
    expect(create({ level: 11 }).level).toBe(9);
    expect(create({}).level).toBe(1);

    n.randomMax = true;
    n.settings = { 'npcgen.levelFuzzMinLevel': 12, 'npcgen.levelFuzz': 5 };
    expect(create({ level: 12 }).level).toBe(12);
    expect(create({ level: 13 }).level).toBe(18);
  });

  describe('hands', () => {
    const hands = (right?: string, left?: string) => {
      const eq = create({
        items: { equipment: { rightHand: right, leftHand: left } },
      }).items.equipment;
      return [eq[ItemSlot.RightHand]?.name, eq[ItemSlot.LeftHand]?.name];
    };

    beforeEach(() => {
      n.items = {
        Sword: {},
        Greatsword: { twoHanded: true },
        Bow: { twoHanded: true, canShoot: true },
        Sling: { canShoot: true },
        Arrows: { shots: 10 },
        Shield: {},
      };
    });

    it('loads ammo only with a shooting weapon', () => {
      expect(hands('Bow', 'Arrows')).toEqual(['Bow', 'Arrows']);
      expect(hands('Sword', 'Arrows')).toEqual(['Sword', undefined]);
      expect(hands(undefined, 'Arrows')).toEqual([undefined, undefined]);
    });

    it('loads an offhand only without a two-handed or shooting weapon', () => {
      expect(hands('Sword', 'Shield')).toEqual(['Sword', 'Shield']);
      expect(hands(undefined, 'Shield')).toEqual([undefined, 'Shield']);
      expect(hands('Greatsword', 'Shield')).toEqual(['Greatsword', undefined]);
      expect(hands('Bow', 'Shield')).toEqual(['Bow', undefined]);
      expect(hands('Sling', 'Shield')).toEqual(['Sling', undefined]);
    });

    it('skips the none choice from a table', () => {
      hands([{ result: 'Sword' }] as any);
      expect(n.chosen).toBe(1);
      n.chosen = 0;
      expect(hands([{ result: 'none' }] as any)).toEqual([
        undefined,
        undefined,
      ]);
      expect(hands(undefined, [{ result: 'none' }] as any)).toEqual([
        undefined,
        undefined,
      ]);
    });
  });

  it('loads other equipment and filters container items', () => {
    const npc = create({
      items: {
        equipment: {
          [ItemSlot.Armor]: 'Tunic',
          [ItemSlot.Head]: [{ result: 'none', chance: 1 }],
          [ItemSlot.Feet]: undefined,
        },
        sack: [
          { result: 'Always', chance: -1 },
          { result: 'Rolled', chance: 5, maxChance: 50 },
          { result: 'Default', chance: 0 },
          { result: '', chance: -1 },
        ],
        belt: [{ result: 'Belted', chance: 3 }],
      },
    });
    expect(npc.items.equipment[ItemSlot.Armor]).toEqual({ name: 'Tunic' });
    expect(npc.items.equipment[ItemSlot.Head]).toBeUndefined();
    expect(n.created.filter((name) => name === '')).toHaveLength(1);
    expect(npc.items.sack.items).toEqual([
      { name: 'Always' },
      { name: 'Rolled' },
      { name: 'Default' },
    ]);
    expect(npc.items.belt.items).toEqual([{ name: 'Belted' }]);
    expect(n.log).toContain('rollY:5/50');
    expect(n.log).toContain('rollY:0/100');
    expect(n.log).toContain('rollY:3/100');

    n.rollY = false;
    const none = create({
      items: {
        sack: [{ result: 'Rolled', chance: 5 }],
        belt: [{ result: 'B', chance: 5 }],
      },
    });
    expect(none.items.sack.items).toEqual([]);
    expect(none.items.belt.items).toEqual([]);
  });

  it('fills zeroed stats and skills from the challenge table', () => {
    n.challenge.byClass[BaseClass.Mage] = {
      cr: {},
      meta: { allStatsMult: 1.5, allSkillsMult: 2 },
    };
    n.challenge.byType[MonsterClass.Beast] = {
      cr: {},
      meta: { allStatsMult: 1.1, allSkillsMult: 1.3 },
    };
    const npc = create({
      level: 5,
      baseClass: BaseClass.Mage,
      monsterClass: MonsterClass.Beast,
      stats: { [Stat.STR]: 0 },
      skills: { [Skill.Martial]: 0 },
    });
    for (const stat of [
      Stat.STR,
      Stat.AGI,
      Stat.DEX,
      Stat.INT,
      Stat.WIS,
      Stat.WIL,
      Stat.CON,
      Stat.CHA,
      Stat.LUK,
    ]) {
      expect(npc.stats[stat]).toBe(16);
    }
    expect(npc.skills[Skill.Conjuration]).toBe(1000);
    expect(npc.skills[Skill.Thievery]).toBe(1000);
  });

  it('keeps set stats and skills', () => {
    const npc = create({
      level: 5,
      stats: { [Stat.STR]: 3 },
      skills: { [Skill.Martial]: 1, [Skill.Thievery]: 0 },
    });
    expect(npc.stats[Stat.STR]).toBe(3);
    expect(npc.stats[Stat.AGI]).toBeUndefined();
    expect(npc.skills[Skill.Martial]).toBe(1);
    expect(npc.skills[Skill.Thievery]).toBe(200);
  });

  it('applies other stats, level boosts and challenge rating', () => {
    n.challenge.global.stats.otherStats = {
      5: { [Stat.Mitigation]: 4, [Stat.Offense]: 2 },
    };
    n.challenge.global.cr = { 3: { [Stat.Offense]: 1, damageFactor: 2 } };
    n.challenge.byClass[BaseClass.Mage] = {
      cr: { 3: { [Stat.Defense]: 2, [Stat.Offense]: 1 } },
    };
    n.challenge.byType[MonsterClass.Beast] = {
      cr: { 3: { [Stat.Defense]: 3, [Stat.Offense]: 1 } },
    };
    const npc = create({
      level: 5,
      cr: 3,
      baseClass: BaseClass.Mage,
      monsterClass: MonsterClass.Beast,
      stats: { [Stat.Offense]: 10 },
      otherStats: { [Stat.Mitigation]: 6, [Stat.Defense]: 0 },
    });
    expect(npc.stats[Stat.Mitigation]).toBe(10);
    expect(npc.stats[Stat.Offense]).toBe(15);
    expect(npc.stats[Stat.Defense]).toBe(5);
    expect(npc.stats[Stat.DamageFactor]).toBe(2);
    expect(n.challenge.global.cr[3]).toEqual({
      [Stat.Offense]: 1,
      damageFactor: 2,
    });

    expect(create({ cr: 30 }).stats[Stat.DamageFactor]).toBe(1);
    n.challenge.global.cr[10] = { damageFactor: 7 };
    expect(create({ cr: 30 }).stats[Stat.DamageFactor]).toBe(7);
    n.challenge.global.cr[-10] = { damageFactor: 8 };
    expect(create({ cr: -30 }).stats[Stat.DamageFactor]).toBe(8);
  });

  it('rolls fixed or challenge-based xp, gold, hp and mp', () => {
    const fixed = create({
      level: 5,
      giveXp: { min: 1, max: 9 },
      gold: { min: 3, max: 4 },
      hp: { min: 20, max: 30 },
      mp: { min: 5, max: 7 },
    });
    expect(fixed.giveXp).toEqual({ min: 1, max: 9 });
    expect(fixed.currency[Currency.Gold]).toBe(4);
    expect(fixed.hp.maximum).toBe(30);
    expect(fixed.stats[Stat.HP]).toBe(30);
    expect(fixed.mp.maximum).toBe(7);
    expect(fixed.stats[Stat.MP]).toBe(7);

    n.challenge.byClass[BaseClass.Mage] = {
      cr: {},
      meta: { giveXpMult: 2, goldMult: 3, hpMult: 1.5, mpMult: 2.5 },
    };
    n.challenge.byType[MonsterClass.Beast] = {
      cr: {},
      meta: { giveXpMult: 1.5, goldMult: 1, hpMult: 2, mpMult: 1 },
    };
    const auto = (extra: object) =>
      create({
        level: 5,
        baseClass: BaseClass.Mage,
        monsterClass: MonsterClass.Beast,
        ...extra,
      });
    expect(auto({ giveXp: { min: -1, max: 9 } }).giveXp).toEqual({
      min: 300,
      max: 600,
    });
    expect(auto({ giveXp: { min: 1, max: -1 } }).giveXp).toEqual({
      min: 300,
      max: 600,
    });
    expect(auto({ gold: { min: 1, max: -1 } }).currency[Currency.Gold]).toBe(
      60,
    );
    expect(auto({ gold: { min: -1, max: 1 } }).currency[Currency.Gold]).toBe(
      60,
    );
    expect(auto({ hp: { min: 1, max: -1 } }).hp.maximum).toBe(180);
    expect(auto({ hp: { min: -1, max: 1 }, hpMult: 2 }).hp.maximum).toBe(360);
    expect(auto({ mp: { min: 2, max: 4 } }).mp.maximum).toBe(10);

    n.randomMax = false;
    expect(auto({ hp: { min: -1, max: 1 } }).hp.maximum).toBe(150);
    expect(auto({ gold: { min: -1, max: 1 } }).currency[Currency.Gold]).toBe(
      30,
    );
  });

  it('clamps the challenge level to the max level', () => {
    n.challenge.global.stats.hp = {
      1: { min: 1, max: 2 },
      50: { min: 7, max: 8 },
    };
    expect(create({ level: -5, hp: { min: -1, max: -1 } }).hp.maximum).toBe(2);
    expect(create({ level: 60, hp: { min: -1, max: -1 } }).hp.maximum).toBe(8);
  });

  it('buffs peaceful npcs', () => {
    n.settings['npcgen.levelFuzz'] = 0;
    const traitLevels = {};
    const npc = create({
      level: 30,
      hostility: Hostility.Never,
      stats: stats(1),
      skills: { [Skill.Martial]: 1 },
      traitLevels,
    });
    expect(traitLevels).toEqual({});
    expect(npc.stats[Stat.STR]).toBe(11);
    expect(npc.stats[Stat.LUK]).toBe(11);
    expect(npc.stats[Stat.HP]).toBe(1);
    expect(npc.skills[Skill.Martial]).toBe(1000);
    expect(npc.monsterClass).toBe(MonsterClass.Humanoid);
    expect(npc.traitLevels.DeathGrip).toBe(10);

    const low = create({
      level: 3,
      hostility: Hostility.Never,
      monsterClass: MonsterClass.Beast,
      stats: stats(1),
    });
    expect(low.stats[Stat.STR]).toBe(6);
    expect(low.monsterClass).toBe(MonsterClass.Beast);
  });

  it('normalizes usable skills and learns them', () => {
    const skills = [{ result: 'Charge', chance: 2 }];
    const npc = create({ usableSkills: skills });
    expect(npc.usableSkills).toEqual([{ result: 'Charge', chance: 2 }]);
    expect(npc.usableSkills).not.toBe(skills);

    const plain = create({ usableSkills: ['Charge', 'MagicMissile'] });
    expect(plain.usableSkills).toEqual([
      { result: 'Charge', chance: 1 },
      { result: 'MagicMissile', chance: 1 },
    ]);
    expect(plain.learnedSpells).toEqual({
      charge: LearnedSpell.FromTraits,
      magicmissile: LearnedSpell.FromTraits,
    });

    const bite = ['Bite'];
    expect(create({ usableSkills: bite }).usableSkills).toEqual([
      { result: 'Bite', chance: 1 },
      { result: 'Attack', chance: 1 },
    ]);
    expect(bite).toEqual(['Bite']);
  });

  it('adds base effects before recalculating', () => {
    create({
      baseEffects: [{ name: 'Rage', endsAt: 5, extra: { potency: 2 } }],
    });
    expect(n.log.slice(0, 2)).toEqual([
      {
        effect: [
          '',
          'Rage',
          { effect: { extra: { potency: 2 }, duration: 5 } },
          false,
        ],
      },
      'recalc',
    ]);
  });

  describe('dialog', () => {
    it('skips the parser for natural resources', () => {
      const npc = create({ allegiance: Allegiance.NaturalResource });
      expect(npc.dialogParser).toBeUndefined();
      expect(n.log).not.toContain('trickortreat');
    });

    it('runs keyword actions until one stops', () => {
      const npc = create({
        dialog: {
          keyword: {
            hello: { actions: ['a', 'b', 'c'] },
            bye: {},
          },
        },
      });
      Object.assign(npc, { map: 'Town', x: 2, y: 3 });
      expect(npc.dialogParser).toBeDefined();
      expect(Object.keys(n.commands)).toEqual(['hello', 'bye']);

      const hello = n.commands['hello']!;
      expect(hello({})).toBeUndefined();
      expect(hello({ env: {} })).toBeUndefined();

      n.log = [];
      n.actions = [
        { messages: ['hi'], shouldContinue: true },
        { messages: ['there', 'you'], shouldContinue: false },
      ];
      expect(hello({ env: { player: { uuid: 'p' } } })).toEqual([
        'hi',
        'there',
        'you',
      ]);
      expect(n.log).toEqual(['action:a:p', 'action:b:p']);

      n.log = [];
      n.actions = [
        { messages: ['1'], shouldContinue: true },
        { messages: ['2'], shouldContinue: true },
        { messages: ['3'], shouldContinue: true },
      ];
      expect(hello({ env: { player: { uuid: 'p' } } })).toEqual([
        '1',
        '2',
        '3',
      ]);
      expect(n.log.slice(3)).toEqual(['face:p', 'update:Town:2,3']);

      n.log = [];
      expect(n.commands['bye']!({ env: { player: { uuid: 'p' } } })).toEqual(
        [],
      );
      expect(n.log).toEqual(['face:p', 'update:Town:2,3']);
    });
  });

  describe('behaviors', () => {
    it('throws for an unknown behavior', () => {
      expect(() => create({ behaviors: [{ type: 'Nope' }] })).toThrow(
        'Could not find npc behavior type Nope',
      );
    });

    it('inits behaviors with extra props merged into a copy', () => {
      const behavior = { type: BehaviorType.Crier, props: ['message'] };
      const npc = create({
        behaviors: [behavior, { type: BehaviorType.Crier }],
        extraProps: { message: 'Hear ye' },
      });
      expect(npc.behaviors).toHaveLength(2);
      const inits = n.log.filter(
        (l) => typeof l === 'object' && l && 'init' in l,
      ) as Array<{ init: unknown[] }>;
      expect(inits[0]!.init).toEqual([
        game,
        npc,
        npc.dialogParser,
        { type: BehaviorType.Crier, props: ['message'], message: 'Hear ye' },
      ]);
      expect(inits[1]!.init[3]).toEqual({ type: BehaviorType.Crier });
      expect(behavior).toEqual({
        type: BehaviorType.Crier,
        props: ['message'],
      });
    });
  });

  describe('potions', () => {
    const sacks = () => n.log.filter((l) => l === 'sack:Instant Heal Bottle');

    it('gives humanoids potions by level', () => {
      n.settings['npcgen.levelFuzz'] = 0;
      const human = { monsterClass: MonsterClass.Humanoid };
      create({ ...human, level: 25 });
      expect(sacks()).toHaveLength(0);

      create({ ...human, level: 26 });
      expect(sacks()).toHaveLength(1);

      n.log = [];
      create({ ...human, level: 40 });
      expect(sacks()).toHaveLength(1);

      n.log = [];
      create({ ...human, level: 41 });
      expect(sacks()).toHaveLength(2);

      n.log = [];
      n.randomMax = false;
      create({ ...human, level: 41 });
      expect(sacks()).toHaveLength(0);
    });

    it('gives other npcs none', () => {
      create({ monsterClass: MonsterClass.Beast, level: 45 });
      expect(sacks()).toHaveLength(0);
    });
  });
});
