import type {
  BaseSpell,
  ICharacter,
  IServerGame,
  ISpellData,
} from '@lotr/interfaces';
import {
  Allegiance,
  DamageClass,
  ItemSlot,
  MessageType,
  Skill,
  SoundEffect,
  Stat,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  spellCast,
  spellCastVFX,
  spellCanCast,
  spellCooldownReset,
  spellPotencyGet,
  spellRefAdd,
  spellRefGet,
  spellSettingsLoad,
} from './spellcast';

const s = vi.hoisted(() => ({
  log: [] as unknown[],
  settings: {} as Record<string, unknown>,
  classSkill: {} as Record<string, string>,
  spells: {} as Record<string, any>,
  worldMult: 0,
  skills: {} as Record<string, number>,
  stats: {} as Record<string, number>,
  effects: {} as Record<string, any>,
  traits: {} as Record<string, number>,
  dead: new Set<string>(),
  players: new Set<string>(),
  hostile: false,
  rolls: [] as boolean[],
  oneToStat: {} as Record<string, number>,
  random: 0,
  skillLevel: 0,
  duration: 20,
  diceOffset: 0,
}));

vi.mock('lodash', async (orig) => {
  const lodash = (await orig<{ default: object }>()).default;
  return {
    ...lodash,
    random: (lo: number, hi: number) => {
      s.log.push(`random:${lo},${hi}`);
      return s.random;
    },
  };
});
vi.mock('@lotr/db', () => ({
  dbWorldSpellMultiplierGet: () => s.worldMult,
}));
vi.mock('@lotr/characters', () => ({
  castStat: () => Stat.INT,
  getSkillLevel: (_: unknown, skill: string) => s.skills[skill] ?? 0,
  getStat: (c: ICharacter, stat: Stat) => s.stats[`${c.name}:${stat}`] ?? 0,
  isDead: (c: ICharacter) => s.dead.has(c.name),
  isPlayer: (c: ICharacter) => s.players.has(c.name),
  targetCheckForHostility: () => s.hostile,
  oneToStat: (c: ICharacter, stat: Stat) =>
    s.oneToStat[`${c.name}:${stat}`] ?? 0,
}));
vi.mock('@lotr/content', () => ({
  effectGet: () => ({ effect: { extra: {} }, tooltip: { icon: 'paw' } }),
  itemPropertiesGet: (item: Record<string, unknown>) => item,
  settingClassConfigGet: (cls: string) => s.classSkill[cls],
  settingGameGet: (cat: string, key: string) => s.settings[`${cat}.${key}`],
  spellGet: (name: string) => s.spells[name],
  traitLevelValue: (_: unknown, t: string) => s.traits[t] ?? 0,
}));
vi.mock('@lotr/effects', () => ({
  getEffect: (_: unknown, e: string) => s.effects[e],
  getEffectPotency: (_: unknown, e: string) => s.effects[e]?.potency ?? 0,
  hasEffect: (_: unknown, e: string) => !!s.effects[e],
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (c: ICharacter, src: unknown, name: string, data: unknown) =>
    s.log.push({
      effect: name,
      on: c.name,
      src: (src as ICharacter)?.name ?? src,
      data,
    }),
}));
vi.mock('@lotr/exp', () => ({
  calcSkillLevelForCharacter: () => s.skillLevel,
}));
vi.mock('@lotr/logger', () => ({
  consoleError: (tag: string, e: Error) => s.log.push(`error:${e.message}`),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (
    c: ICharacter,
    m: { message: string; sfx?: string },
    types?: MessageType[],
  ) => s.log.push({ log: m.message, to: c.name, sfx: m.sfx, types }),
  messageSendSimple: (c: ICharacter, m: string) => s.log.push(`${c.name}:${m}`),
}));
vi.mock('@lotr/rng', () => ({
  diceRoll: (n: number, sides: number) => n * sides + s.diceOffset,
  rollInOneHundred: (n: number) => {
    s.log.push(`roll:${n}`);
    return s.rolls.shift() ?? true;
  },
}));
vi.mock('./agro', () => ({
  agroAdd: (a: ICharacter, b: ICharacter, n: number) =>
    s.log.push(`agro:${a.name}:${b.name}:${n}`),
}));
vi.mock('./playerskill', () => ({
  playerSkillFlag: (c: ICharacter, sk: unknown) =>
    s.log.push({ flag: sk, who: c.name }),
  playerSkillGainCurrent: (c: ICharacter, n: number) =>
    s.log.push(`gainCurrent:${c.name}:${n}`),
}));

vi.mock('./combat', () => ({
  combatMagicalAttack: (_: unknown, a: ICharacter, b: ICharacter, opts: any) =>
    s.log.push({ attack: a?.name, target: b.name, ...opts }),
}));

const game = {} as unknown as IServerGame;

const makeRef = () =>
  ({
    showAoEVFX: (c: ICharacter, x: number, y: number, map: string) =>
      s.log.push(`vfx:${c?.name}:${x},${y}:${map}`),
    getOverrideEffectInfo: (
      c: ICharacter,
      t: ICharacter,
      d: ISpellData,
      o: unknown,
    ) => {
      s.log.push({ info: c?.name, t: t?.name, o });
      return { effect: { duration: s.duration, extra: { potency: 7 } } };
    },
    cast: (c: ICharacter, t: ICharacter, opts: any) =>
      s.log.push({
        cast: c?.name,
        t: t?.name,
        ...opts,
        spellData: opts.spellData.spellName,
      }),
  }) as unknown as BaseSpell;

const char = (name: string, over: Record<string, unknown> = {}) =>
  ({
    name,
    baseClass: 'Mage',
    level: 10,
    items: { equipment: {} },
    ...over,
  }) as unknown as ICharacter;

const spell = (spellMeta: Record<string, unknown> = {}, over = {}) =>
  ({ spellName: 'Bolt', spellMeta, ...over }) as unknown as ISpellData;

beforeEach(() => {
  Object.assign(s, {
    log: [],
    settings: {},
    classSkill: { Mage: Skill.Conjuration },
    spells: {},
    worldMult: 0,
    skills: { [Skill.Conjuration]: 9 },
    stats: { [`me:${Stat.INT}`]: 3 },
    effects: {},
    traits: {},
    dead: new Set(),
    players: new Set(),
    hostile: false,
    rolls: [],
    oneToStat: {},
    random: 0,
    skillLevel: 0,
    duration: 20,
    diceOffset: 0,
  });
  spellSettingsLoad();
});

describe('spell refs', () => {
  it('adds and reads spell refs', () => {
    const ref = makeRef();
    spellRefAdd('Bolt', ref);
    expect(spellRefGet('Bolt')).toBe(ref);
    expect(spellRefGet('Nothing')).toBeUndefined();
  });
});

describe('spellPotencyGet', () => {
  it('is 1 without a caster', () => {
    expect(spellPotencyGet(undefined, undefined, spell())).toBe(1);
  });

  it('rolls skill plus bonus rolls by the cast stat', () => {
    s.random = 2;
    expect(
      spellPotencyGet(
        char('me'),
        undefined,
        spell({}, { bonusRollsMin: 1, bonusRollsMax: 4 }),
      ),
    ).toBe((10 + 2) * 3);
    expect(s.log).toEqual(['random:1,4']);

    s.log = [];
    s.random = 0;
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(10 * 3);
    expect(s.log).toEqual(['random:0,0']);
  });

  it('uses static potency without random rolls', () => {
    s.diceOffset = 1;
    expect(
      spellPotencyGet(
        char('me'),
        undefined,
        spell({ staticPotency: true }, { bonusRollsMax: 4 }),
      ),
    ).toBe(30);
    expect(s.log).toEqual([]);
  });

  it('averages weapon skills without a class cast skill', () => {
    s.classSkill = {};
    s.skills = { [Skill.Sword]: 3, [Skill.Mace]: 6, [Skill.Martial]: 1 };
    const armed = char('me', {
      items: {
        equipment: {
          [ItemSlot.RightHand]: {
            type: Skill.Sword,
            secondaryType: Skill.Mace,
          },
        },
      },
    });
    expect(
      spellPotencyGet(armed, undefined, spell({ useSkillAsPotency: true })),
    ).toBe(5);

    const single = char('me', {
      items: { equipment: { [ItemSlot.RightHand]: { type: Skill.Sword } } },
    });
    expect(
      spellPotencyGet(single, undefined, spell({ useSkillAsPotency: true })),
    ).toBe(4);

    expect(
      spellPotencyGet(
        char('me'),
        undefined,
        spell({ useSkillAsPotency: true }),
      ),
    ).toBe(2);
  });

  it('applies the world, spell and skill multipliers', () => {
    expect(
      spellPotencyGet(
        char('me'),
        undefined,
        spell({ useSkillAsPotency: true }, { potencyMultiplier: 1.5 }),
      ),
    ).toBe(15);
    s.worldMult = 2;
    expect(
      spellPotencyGet(
        char('me'),
        undefined,
        spell({ useSkillAsPotency: true }, { potencyMultiplier: 1.5 }),
      ),
    ).toBe(20);

    s.worldMult = 0;
    expect(
      spellPotencyGet(
        char('me'),
        undefined,
        spell(
          {},
          {
            skillMultiplierChanges: [
              [5, 2],
              [10, 3],
              [11, 5],
            ],
          },
        ),
      ),
    ).toBe(90);
  });

  it('adds arcane hunger charges to attack spells', () => {
    s.effects.ArcaneHunger = { effectInfo: { charges: 5 } };
    expect(
      spellPotencyGet(char('me'), undefined, spell({ doesAttack: true })),
    ).toBe(45);
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(30);
    s.effects.ArcaneHunger = { effectInfo: {} };
    expect(
      spellPotencyGet(char('me'), undefined, spell({ doesAttack: true })),
    ).toBe(30);
  });

  it('divides for encumbrance and for a failed dazed roll', () => {
    s.effects.Encumbered = {};
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(15);

    s.settings['spell.encumberedDivisor'] = 3;
    spellSettingsLoad();
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(10);

    s.effects = { Dazed: { potency: 40 } };
    s.log = [];
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(15);
    expect(s.log).toEqual([
      'random:0,0',
      'roll:40',
      {
        log: 'You struggle to concentrate!',
        to: 'me',
        sfx: undefined,
        types: [MessageType.Miscellaneous],
      },
    ]);

    s.settings['spell.dazedDivisor'] = 5;
    spellSettingsLoad();
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(6);

    s.rolls = [false];
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(30);
  });

  it('never goes below 1', () => {
    s.stats = {};
    expect(spellPotencyGet(char('me'), undefined, spell())).toBe(1);
  });
});

describe('spellCanCast', () => {
  it('refuses a spell that is still cooling down', () => {
    const until = Date.now() + 60_000;
    const me = char('me', { spellCooldowns: { Bolt: until, Heal: 1 } });
    expect(spellCanCast(me, 'Bolt')).toBe(false);
    expect(spellCanCast(me, 'Heal')).toBe(true);
    expect(spellCanCast(char('x'), 'Bolt')).toBe(true);
  });
});

describe('spellCooldownReset', () => {
  it('clears one cooldown', () => {
    const me = char('me', { spellCooldowns: { Bolt: 5, Heal: 6 } });
    spellCooldownReset(me, 'Bolt');
    expect(me.spellCooldowns).toEqual({ Heal: 6 });
    expect(() => spellCooldownReset(char('x'), 'Bolt')).not.toThrow();
  });
});

describe('spellCastVFX', () => {
  it('shows the vfx or logs a missing spell or ref', () => {
    spellCastVFX('Nope', char('me'), 1, 2, 'Town');
    expect(s.log).toEqual(['error:Tried to cast invalid spell Nope.']);

    s.log = [];
    s.spells.Ghost = spell();
    spellCastVFX('Ghost', char('me'), 1, 2, 'Town');
    expect(s.log).toEqual(['error:Tried to ref invalid spell Ghost.']);

    s.log = [];
    s.spells.Bolt = spell();
    spellRefAdd('Bolt', makeRef());
    spellCastVFX('Bolt', char('me'), 1, 2, 'Town');
    expect(s.log).toEqual(['vfx:me:1,2:Town']);
  });
});

describe('spellCast', () => {
  const castOf = (opts: Record<string, unknown> = {}) => ({
    cast: 'me',
    t: 'you',
    potency: 30,
    range: 0,
    duration: 0,
    callbacks: undefined,
    spellData: 'Bolt',
    originalArgs: undefined,
    ...opts,
  });

  beforeEach(() => {
    s.spells.Bolt = spell();
    spellRefAdd('Bolt', makeRef());
  });

  it('needs a caster or target, a living target, a spell and a ref', () => {
    spellCast(game, 'Bolt');
    spellCast(game, 'Bolt', char('me'), char('dead'));
    s.dead.add('dead');
    spellCast(game, 'Bolt', char('me'), char('dead'));
    expect(
      s.log.filter((l: any) => typeof l === 'object' && 'cast' in l),
    ).toHaveLength(1);

    s.log = [];
    spellCast(game, 'Nope', char('me'));
    s.spells.Ghost = spell();
    spellCast(game, 'Ghost', char('me'));
    expect(s.log).toEqual([
      'error:Tried to cast invalid spell Nope.',
      'error:Tried to ref invalid spell Ghost.',
    ]);
  });

  it('casts at a position with no caster or target', () => {
    spellCast(game, 'Bolt', undefined, undefined, {}, undefined, undefined, {
      x: 1,
      y: 2,
      map: 'Town',
    });
    expect(s.log).toEqual([
      'roll:100',
      castOf({
        cast: undefined,
        t: undefined,
        potency: 1,
        x: 1,
        y: 2,
        map: 'Town',
      }),
    ]);
  });

  it('only casts a plain spell', () => {
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toEqual([
      'roll:100',
      { flag: [Skill.Conjuration], who: 'me' },
      'gainCurrent:me:1',
      'random:0,0',
      castOf(),
    ]);
  });

  it('casts with potency, range, duration and position', () => {
    const cb = { done: true };
    spellCast(
      game,
      'Bolt',
      char('me'),
      char('you'),
      { range: 2, duration: 9 },
      cb,
      { stringArgs: 'x' },
      { x: 1, y: 2, map: 'Town' },
    );
    expect(s.log.at(-1)).toEqual(
      castOf({
        range: 2,
        duration: 9,
        callbacks: cb,
        originalArgs: { stringArgs: 'x' },
        x: 1,
        y: 2,
        map: 'Town',
      }),
    );

    s.log = [];
    s.spells.Bolt = spell({ range: 4 });
    spellCast(game, 'Bolt', char('me'), char('you'), { potency: 11 });
    expect(s.log.at(-1)).toEqual(castOf({ potency: 11, range: 4 }));
  });

  it('flags the cast skill for players and gains skill on full casts', () => {
    s.players.add('me');
    s.skillLevel = 3;
    s.spells.Bolt = spell({}, { maxSkillForGain: 5 });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.slice(0, 4)).toEqual([
      { flag: Skill.Conjuration, who: 'me' },
      'roll:100',
      { flag: [Skill.Conjuration], who: 'me' },
      'gainCurrent:me:1',
    ]);

    s.log = [];
    s.effects.Hidden = {};
    s.spells.Bolt = spell({ aoe: true }, { maxSkillForGain: 5 });
    spellCast(game, 'Bolt', char('me', { spellCooldowns: {} }), char('you'));
    expect(s.log.slice(2, 4)).toEqual([
      { flag: [Skill.Conjuration, Skill.Thievery], who: 'me' },
      'gainCurrent:me:0.01',
    ]);

    s.log = [];
    s.settings['spell.encumberedDivisor'] = 7;
    s.settings['spell.skillGainedPerCast'] = 4;
    s.settings['spell.skillGainedPerAOECast'] = 0.5;
    spellSettingsLoad();
    s.effects = {};
    s.spells.Bolt = spell({}, { maxSkillForGain: 5 });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log[3]).toBe('gainCurrent:me:4');

    s.log = [];
    s.spells.Bolt = spell({ aoe: true }, { maxSkillForGain: 5 });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log[3]).toBe('gainCurrent:me:0.5');

    s.log = [];
    s.classSkill.Mage = Skill.Thievery;
    s.effects.Hidden = {};
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log[2]).toEqual({ flag: [Skill.Thievery], who: 'me' });
  });

  it('flags no skill for a class without a cast skill', () => {
    s.players.add('me');
    s.classSkill = {};
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.some((l) => !!(l as { flag?: unknown }).flag)).toBe(false);
  });

  it('skips skill gain over the cap, without a cast skill or below full chance', () => {
    s.skillLevel = 6;
    s.spells.Bolt = spell({}, { maxSkillForGain: 5 });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.some((l) => `${l}`.startsWith('gainCurrent'))).toBe(false);

    s.log = [];
    s.skillLevel = 0;
    s.spells.Bolt = spell();
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.some((l) => `${l}`.startsWith('gainCurrent'))).toBe(true);

    s.log = [];
    s.classSkill = {};
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.some((l) => `${l}`.startsWith('gainCurrent'))).toBe(false);

    s.log = [];
    s.classSkill = { Mage: Skill.Conjuration };
    spellCast(game, 'Bolt', char('me'), char('you'), { chance: 50 });
    expect(s.log[0]).toBe('roll:50');
    expect(s.log.some((l) => `${l}`.startsWith('gainCurrent'))).toBe(false);
  });

  it('treats a guaranteed weapon strike as a strike', () => {
    s.players.add('me');
    s.spells.Bolt = spell({}, { maxSkillForGain: 5, cooldown: 30 });
    const until = Date.now() + 5000;
    const me = char('me', { spellCooldowns: { Bolt: until } });
    spellCast(game, 'Bolt', me, char('you'), { chance: 100 });
    expect(s.log.some((x) => String(x).startsWith('gainCurrent'))).toBe(false);
    expect(s.log).not.toContain('me:That spell is still cooling down!');
    expect(s.log.at(-1)).toMatchObject({ cast: 'me', t: 'you' });
    expect(me.spellCooldowns.Bolt).toBe(until);
  });

  it('holds only the first target of a cast to the cooldown', () => {
    s.spells.Bolt = spell({}, { cooldown: 30 });
    const me = char('me');
    const cast = (who: string, targetNumber: number) =>
      spellCast(game, 'Bolt', me, char(who), {}, undefined, { targetNumber });

    cast('one', 0);
    cast('two', 1);
    expect(s.log).not.toContain('me:That spell is still cooling down!');
    expect(s.log.at(-1)).toMatchObject({ cast: 'me', t: 'two' });

    s.log = [];
    cast('one', 0);
    expect(s.log).toEqual(['roll:100', 'me:That spell is still cooling down!']);
  });

  it('stops when the chance roll fails', () => {
    s.rolls = [false];
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toEqual(['roll:100']);
  });

  it('respects and sets cooldowns, except for gms', () => {
    s.spells.Bolt = spell({}, { cooldown: 10 });
    const me = char('me');
    const before = Date.now();
    spellCast(game, 'Bolt', me, char('you'));
    expect(me.spellCooldowns!['Bolt']).toBeGreaterThanOrEqual(before + 10000);

    s.log = [];
    spellCast(game, 'Bolt', me, char('you'));
    expect(s.log).toEqual(['roll:100', 'me:That spell is still cooling down!']);

    s.log = [];
    const gm = char('me', {
      allegiance: Allegiance.GM,
      spellCooldowns: { Bolt: Date.now() + 99999 },
    });
    spellCast(game, 'Bolt', gm, char('you'));
    expect(s.log.at(-1)).toMatchObject({ cast: 'me' });

    s.spells.Bolt = spell();
    const fresh = char('me');
    spellCast(game, 'Bolt', fresh, char('you'));
    expect(fresh.spellCooldowns).toBeUndefined();
  });

  it('fizzles on listed effects', () => {
    s.spells.Bolt = spell({ fizzledBy: ['Mirror'] });
    s.effects.Mirror = {};
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toEqual(['me:Your Bolt spell fizzles on that creature!']);

    s.log = [];
    spellCast(game, 'Bolt', undefined, char('you'));
    expect(s.log).toEqual([]);

    s.spells.Bolt = spell({ fizzledBy: [] });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.at(-1)).toMatchObject({ cast: 'me' });
  });

  it('refuses buffs on hostile non-players', () => {
    s.spells.Bolt = spell({ noHostileTarget: true });
    s.hostile = true;
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toEqual([
      'me:You cannot target that creature with this spell!',
    ]);

    s.log = [];
    s.players.add('you');
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.at(-1)).toMatchObject({ cast: 'me' });
  });

  it('adds bonus agro', () => {
    s.spells.Bolt = spell({ bonusAgro: 6 });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toContain('agro:me:you:6');
  });

  it('lets targets resist', () => {
    s.spells.Bolt = spell({ canBeResisted: true, resistLowerTrait: 'Pierce' });
    s.oneToStat = { [`me:${Stat.INT}`]: 5, [`you:${Stat.WIL}`]: 4 };
    s.stats[`you:${Stat.SavingThrow}`] = 2;
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.at(-1)).toBe('me:you resisted your spell!');

    s.log = [];
    s.traits.Pierce = 1;
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.at(-1)).toMatchObject({ cast: 'me' });

    s.log = [];
    s.traits = {};
    s.spells.Bolt = spell({ canBeResisted: true });
    s.stats[`you:${Stat.SavingThrow}`] = 1;
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.at(-1)).toMatchObject({ cast: 'me' });
  });

  it('messages the target', () => {
    s.spells.Bolt = spell({ targetMessage: 'Zap', targetSfx: 'sfx' });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toContainEqual({
      log: 'Zap',
      to: 'you',
      sfx: 'sfx',
      types: undefined,
    });
  });

  it('adds overtime effects, longer for supportive buffs', () => {
    s.spells.Bolt = spell({ doesOvertime: true });
    spellCast(game, 'Bolt', char('me'), char('you'), { potency: 4 });
    expect(s.log).toContainEqual({
      effect: 'Bolt',
      on: 'you',
      src: 'me',
      data: { effect: { duration: 20, extra: { potency: 7 } } },
    });

    s.log = [];
    s.traits.EffectiveSupporter = 0.5;
    s.spells.Bolt = spell({ doesOvertime: true, noHostileTarget: true });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toContainEqual(
      expect.objectContaining({
        data: { effect: { duration: 30, extra: { potency: 7 } } },
      }),
    );

    s.log = [];
    s.duration = -1;
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toContainEqual(
      expect.objectContaining({
        data: { effect: { duration: -1, extra: { potency: 7 } } },
      }),
    );

    s.log = [];
    s.duration = 20;
    spellCast(game, 'Bolt', undefined, char('you'));
    expect(s.log).toContainEqual(
      expect.objectContaining({
        src: 'somebody',
        data: { effect: { duration: 20, extra: { potency: 7 } } },
      }),
    );
  });

  it('summons creatures through find familiar', () => {
    s.spells.Bolt = spell({ creatureSummoned: ['Wolf'] });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log).toContainEqual({ info: 'me', t: 'me', o: {} });
    expect(s.log).toContainEqual({
      effect: 'FindFamiliar',
      on: 'you',
      src: 'me',
      data: {
        effect: {
          duration: 20,
          extra: { potency: 7, effectIcon: 'paw', summonCreatures: ['Wolf'] },
        },
        tooltip: { icon: 'paw' },
      },
    });

    s.log = [];
    s.spells.Bolt = spell({ creatureSummoned: [] });
    spellCast(game, 'Bolt', char('me'), char('you'));
    expect(s.log.some((l: any) => l.effect === 'FindFamiliar')).toBe(false);
  });

  it('attacks and heals with magical attacks per cast', () => {
    s.spells.Bolt = spell(
      {
        doesAttack: true,
        doesHeal: true,
        casterAttackMessage: 'hit',
        targetAttackMessage: 'ow',
        extraAttackTrait: 'Twice',
      },
      { damageClass: DamageClass.Fire },
    );
    s.traits.Twice = 1;
    spellCast(game, 'Bolt', char('me'), char('you'), { potency: 8 });
    const hits = s.log.filter((l: any) => l.target);
    expect(hits).toEqual([
      {
        attack: 'me',
        target: 'you',
        atkMsg: 'hit',
        defMsg: 'ow',
        sfx: SoundEffect.CombatHitSpell,
        damage: 8,
        damageClass: DamageClass.Fire,
        spellData: s.spells.Bolt,
      },
      {
        attack: 'me',
        target: 'you',
        atkMsg: 'hit',
        defMsg: 'ow',
        sfx: SoundEffect.SpellHeal,
        damage: -8,
        damageClass: DamageClass.Fire,
        spellData: s.spells.Bolt,
      },
      expect.objectContaining({ sfx: undefined, damage: 8 }),
      expect.objectContaining({ sfx: undefined, damage: -8 }),
    ]);
    expect(s.log.filter((l: any) => l.cast)).toHaveLength(2);
  });

  it('defaults attack messages and damage classes', () => {
    s.spells.Bolt = spell({ doesAttack: true, doesHeal: true });
    spellCast(game, 'Bolt', char('me'), char('you'), { potency: 8 });
    const hits = s.log.filter((l: any) => l.target) as any[];
    expect(hits.map((h) => [h.atkMsg, h.defMsg, h.damageClass])).toEqual([
      ['', '', DamageClass.Energy],
      ['', '', DamageClass.Heal],
    ]);

    s.log = [];
    spellCast(game, 'Bolt', char('me'), char('you'), {
      potency: 8,
      damageClass: DamageClass.Ice,
    });
    expect(
      (s.log.filter((l: any) => l.target) as any[]).map((h) => h.damageClass),
    ).toEqual([DamageClass.Ice, DamageClass.Ice]);
  });

  it('makes magic missile sonic with the trait', () => {
    s.spells.MagicMissile = spell(
      { doesAttack: true },
      { spellName: 'MagicMissile' },
    );
    spellRefAdd('MagicMissile', makeRef());
    s.traits.SonicMissiles = 1;
    spellCast(game, 'MagicMissile', char('me'), char('you'), { potency: 3 });
    expect(s.log.find((l: any) => l.target)).toMatchObject({
      damageClass: DamageClass.Sonic,
    });

    s.log = [];
    s.spells.Bolt = spell({ doesAttack: true });
    spellCast(game, 'Bolt', char('me'), char('you'), { potency: 3 });
    expect(s.log.find((l: any) => l.target)).toMatchObject({
      damageClass: DamageClass.Energy,
    });

    s.log = [];
    s.traits = {};
    spellCast(game, 'MagicMissile', char('me'), char('you'), { potency: 3 });
    expect(s.log.find((l: any) => l.target)).toMatchObject({
      damageClass: DamageClass.Energy,
    });
  });

  it('builds arcane hunger on attack spells', () => {
    s.spells.Bolt = spell({ doesAttack: true });
    s.traits.ArcaneHunger = 1;
    spellCast(game, 'Bolt', char('me', { level: 8 }), char('you'), {
      potency: 3,
    });
    expect(s.log.at(-1)).toEqual({
      effect: 'ArcaneHunger',
      on: 'me',
      src: 'me',
      data: { effect: { extra: { charges: 1 } } },
    });

    s.log = [];
    s.effects.ArcaneHunger = { effectInfo: { charges: 5 } };
    spellCast(game, 'Bolt', char('me', { level: 8 }), char('you'), {
      potency: 3,
    });
    expect(s.log.at(-1)).toMatchObject({
      data: { effect: { extra: { charges: 5 } } },
    });

    s.log = [];
    s.traits = {};
    spellCast(game, 'Bolt', char('me'), char('you'), { potency: 3 });
    expect(s.log.at(-1)).toMatchObject({ cast: 'me' });

    s.log = [];
    s.traits.ArcaneHunger = 1;
    s.spells.Bolt = spell();
    spellCast(game, 'Bolt', char('me'), char('you'), { potency: 3 });
    expect(s.log.at(-1)).toMatchObject({ cast: 'me' });
  });
});
