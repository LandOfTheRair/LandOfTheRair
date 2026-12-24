import type {
  ICharacter,
  INPC,
  IPlayer,
  IServerGame,
  ISimpleItem,
} from '@lotr/interfaces';
import {
  Allegiance,
  DamageClass,
  GameServerResponse,
  ItemSlot,
  MessageType,
  SoundEffect,
  Stat,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  combatArrowBounceAttempt,
  combatDamageDeal,
  combatDamageModify,
  combatEffectSend,
  combatItemDamageRandom,
  combatMagicalAttack,
  combatOnesidedDamageDeal,
  combatPhysicalAttack,
  combatSettingsLoad,
} from './combat';

const n = vi.hoisted(() => ({
  log: [] as unknown[],
  settings: {} as Record<string, unknown>,
  rolls: [] as boolean[],
  randomMax: true,
  nearby: [] as unknown[],
  incoming: (args: { damage: number }) => args.damage,
  physRes: {} as Record<string, unknown>,
}));

vi.mock('lodash', async (orig) => {
  const actual = (await orig<{ default: object }>()).default;
  return {
    ...actual,
    random: (a: number, b: number) => (n.randomMax ? b : a),
    sample: (arr: unknown[]) => arr[arr.length - 1],
  };
});
vi.mock('@lotr/characters', () => ({
  engageInCombat: (c: ICharacter) => n.log.push(`engage:${c.uuid}`),
  getStat: (c: ICharacter, stat: Stat) =>
    c.totalStats[stat] ?? (stat === Stat.DamageFactor ? 1 : 0),
  hasLearned: (c: ICharacter, spell: string) => !!c.learnedSpells[spell],
  isDead: (c: ICharacter) => c.hp.current <= 0,
  isPlayer: (c: ICharacter) => !!(c as IPlayer).username,
  mana: (c: ICharacter, v: number) => n.log.push(`mana:${c.uuid}:${v}`),
  rollTraitValue: (c: any, trait: string) => !!c.traits?.[trait],
  takeDamage: (c: ICharacter, v: number) => {
    c.hp.current -= v;
    n.log.push(`take:${c.uuid}:${v}`);
  },
}));
vi.mock('@lotr/content', () => ({
  itemPropertyGet: (item: any, prop: string) => item?.[prop],
  settingClassConfigGet: (cls: string) => cls === 'Barbarian',
  settingGameGet: (cat: string, key?: string) =>
    key ? n.settings[`${cat}.${key}`] : n.settings[cat],
  traitLevelValue: (c: any, trait: string) => c.traits?.[trait] ?? 0,
}));
vi.mock('@lotr/effects', () => ({
  getEffect: (c: any, name: string) => c.effects[name],
  hasEffect: (c: any, name: string) => !!c.effects[name],
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (c: ICharacter, source: unknown, name: string, opts: unknown) =>
    n.log.push({
      effect: [c.uuid, (source as ICharacter)?.uuid ?? source, name, opts],
    }),
  effectsHandleOutgoing: (a: ICharacter, d: ICharacter) =>
    n.log.push(`outgoing:${a.uuid}:${d.uuid}`),
  effectsModifyIncomingDamage: (_: unknown, __: unknown, args: any) =>
    n.incoming(args),
}));
vi.mock('@lotr/messages', () => ({
  messageFormat: (c: ICharacter, msg: string, refs: ICharacter[]) =>
    `${msg}<${refs.map((r) => r?.name)}>`,
  messageSendLogToPlayer: (c: ICharacter, opts: unknown, types?: unknown) =>
    n.log.push({ msg: [c.uuid, opts, types] }),
  messageSendLogToRadius: (
    c: ICharacter,
    r: number,
    opts: unknown,
    types: unknown,
  ) => n.log.push({ radius: [c.uuid, r, opts, types] }),
}));
vi.mock('@lotr/rng', () => ({
  rollInOneHundred: (x: number) => {
    n.log.push(`roll:${x}`);
    return n.rolls.shift() ?? false;
  },
}));
vi.mock('@lotr/transmission', () => ({
  transmissionResponseSendPlayer: (...args: unknown[]) =>
    n.log.push({ tx: [(args[0] as ICharacter).uuid, ...args.slice(1)] }),
}));
vi.mock('@lotr/visibility', () => ({
  targetGetPossibleAOE: () => n.nearby,
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({
    state:
      map === 'Gone'
        ? undefined
        : {
            getNPCSpawner: () => ({
              getNPCAI: () => ({
                damageTaken: ({ damage, attacker }: any) =>
                  n.log.push(`ai:${damage}:${attacker?.uuid}`),
              }),
            }),
          },
  }),
}));
vi.mock('./agro', () => ({
  agroAdd: (a: ICharacter, b: ICharacter, v: number) =>
    n.log.push(`agro:${a.uuid}:${b.uuid}:${v}`),
}));
vi.mock('./death', () => ({
  deathDie: (_: unknown, d: ICharacter, k?: ICharacter) =>
    n.log.push(`die:${d.uuid}:${k?.uuid}`),
  deathKill: (k: ICharacter, d: ICharacter) =>
    n.log.push(`kill:${k.uuid}:${d.uuid}`),
}));
vi.mock('./itemcondition', () => ({
  itemConditionLose: (item: ISimpleItem, v: number, c: ICharacter) =>
    n.log.push(`cond:${item.uuid}:${v}:${c.uuid}`),
}));
vi.mock('./spellcast', () => ({
  spellCast: (_: unknown, spell: string, a: ICharacter, d: ICharacter) =>
    n.log.push(`cast:${spell}:${a.uuid}:${d.uuid}`),
}));

vi.mock('./damagephysical', () => ({
  damagePhysicalAttack: (
    _: unknown,
    a: ICharacter,
    d: ICharacter,
    args: unknown,
  ) => {
    n.log.push({ phys: [a.uuid, d.uuid, args] });
    return n.physRes;
  },
}));

const game = {} as unknown as IServerGame;

function charMake(uuid: string, extra: Record<string, unknown> = {}) {
  return {
    uuid,
    name: uuid,
    map: 'Town',
    level: 3,
    hp: { current: 100, minimum: 0, maximum: 100 },
    totalStats: {},
    effects: {},
    learnedSpells: {},
    allegiance: Allegiance.Enemy,
    items: { equipment: {} },
    ...extra,
  } as unknown as INPC;
}

const playerMake = (uuid: string, extra: Record<string, unknown> = {}) =>
  charMake(uuid, { username: uuid, ...extra }) as unknown as IPlayer;

const has = (pred: (x: any) => boolean) => n.log.some(pred);
const msgs = () =>
  n.log.filter((x: any) => x.msg).map((x: any) => x.msg) as any[];

beforeEach(() => {
  n.log = [];
  n.settings = { combat: {} };
  n.rolls = [];
  n.randomMax = true;
  n.nearby = [];
  n.incoming = (args) => args.damage;
  n.physRes = {};
  combatSettingsLoad();
});

describe('combatMagicalAttack', () => {
  it('ignores the dead', () => {
    combatMagicalAttack(
      game,
      playerMake('a'),
      charMake('d', { hp: { current: 0 } }),
      {
        damage: 10,
      },
    );
    expect(n.log).toEqual([]);
  });

  it('engages both sides, damages and sends a magic cfx', () => {
    const a = playerMake('a');
    const d = charMake('d');
    combatMagicalAttack(game, a, d, { damage: 10 });
    expect(n.log.slice(0, 3)).toEqual(['engage:a', 'engage:d', 'roll:0']);
    expect(n.log).toContain('take:d:10');
    expect(n.log).toContainEqual({
      tx: [
        'a',
        GameServerResponse.PlayCFX,
        { defenderUUID: 'd', effect: 'hit-magic' },
      ],
    });
    expect(d.hp.current).toBe(90);
  });

  it('does not engage on zero damage or without an attacker', () => {
    combatMagicalAttack(game, playerMake('a'), charMake('d'), { damage: 0 });
    expect(n.log).not.toContain('engage:a');
    expect(n.log).not.toContain('engage:d');
    n.log = [];
    combatMagicalAttack(game, undefined, charMake('d'), { damage: 5 });
    expect(n.log[0]).toBe('engage:d');
    expect(has((x) => x.tx)).toBe(false);
  });

  it('crits by the loaded multiplier', () => {
    n.settings['combat.magicCriticalMultiplier'] = 3;
    combatSettingsLoad();
    n.rolls = [true];
    const a = playerMake('a', {
      totalStats: { [Stat.SpellCriticalPercent]: 40 },
    });
    combatMagicalAttack(game, a, charMake('d'), { damage: 10 });
    expect(n.log).toContain('roll:40');
    expect(n.log).toContain('take:d:30');
  });

  it('applies will saves with spell or setting thresholds', () => {
    const hitFor = (wil: number, spellData: any) => {
      n.log = [];
      const d = charMake('d', { totalStats: { [Stat.WIL]: wil } });
      combatMagicalAttack(game, playerMake('a'), d, { damage: 100, spellData });
      return n.log.find((x) => `${x}`.startsWith('take:'));
    };
    expect(hitFor(19, {})).toBe('take:d:100');
    expect(hitFor(20, {})).toBe('take:d:70');
    expect(hitFor(10, { willSaveThreshold: 10, willSavePercent: 50 })).toBe(
      'take:d:50',
    );
    expect(hitFor(50, undefined)).toBe('take:d:100');
    n.settings['combat.willSaveThresholdDefault'] = 5;
    n.settings['combat.willSavePercentDefault'] = 10;
    combatSettingsLoad();
    expect(hitFor(5, {})).toBe('take:d:90');
  });

  it('skips will saves on heals', () => {
    const d = charMake('d', { totalStats: { [Stat.WIL]: 99 } });
    combatMagicalAttack(game, playerMake('a'), d, {
      damage: -10,
      spellData: {} as any,
    });
    expect(n.log).toContain('take:d:-10');
  });

  it('turns heal damage negative but sends the cfx by modified damage', () => {
    const d = charMake('d', { hp: { current: 50 } });
    combatMagicalAttack(game, playerMake('a'), d, {
      damage: 20,
      damageClass: DamageClass.Heal,
      atkMsg: 'You heal %0',
    });
    expect(d.hp.current).toBe(70);
    expect(msgs()[0][1].message).toBe('You heal %0<d> [20 health]');
    expect(n.log).toContainEqual({
      tx: [
        'a',
        GameServerResponse.PlayCFX,
        { defenderUUID: 'd', effect: 'hit-magic' },
      ],
    });
    n.log = [];
    combatMagicalAttack(game, playerMake('a'), charMake('e'), { damage: -5 });
    expect(n.log).toContainEqual({
      tx: [
        'a',
        GameServerResponse.PlayCFX,
        { defenderUUID: 'e', effect: 'hit-heal' },
      ],
    });
  });

  it('heals for negative heal damage and treats zero as a heal cfx', () => {
    const d = charMake('d', { hp: { current: 50 } });
    combatMagicalAttack(game, playerMake('a'), d, {
      damage: -20,
      damageClass: DamageClass.Heal,
    });
    expect(d.hp.current).toBe(70);
    n.log = [];
    combatMagicalAttack(game, playerMake('a'), charMake('e'), { damage: 0 });
    expect(n.log).toContainEqual({
      tx: [
        'a',
        GameServerResponse.PlayCFX,
        { defenderUUID: 'e', effect: 'hit-heal' },
      ],
    });
  });

  it('sends no cfx for aoe or overtime hits', () => {
    combatMagicalAttack(game, playerMake('a'), charMake('d'), {
      damage: 5,
      isAoE: true,
    });
    combatMagicalAttack(game, playerMake('a'), charMake('d'), {
      damage: 5,
      isOverTime: true,
    });
    expect(has((x) => x.tx)).toBe(false);
  });

  it('passes messages, sfx, attack number and reflection through', () => {
    const a = playerMake('a');
    combatMagicalAttack(game, a, charMake('d'), {
      damage: 5,
      damageClass: DamageClass.Fire,
      atkMsg: 'A %0',
      defMsg: 'D %0',
      sfx: 'boom' as SoundEffect,
      isOverTime: true,
    });
    const [atk, def] = msgs();
    expect(atk[1].sfx).toBe('boom');
    expect(atk[1].message).toBe('A %0<d> [5 fire damage]');
    expect(atk[2]).toContain(MessageType.OutOvertime);
    expect(def[1].message).toBe('D %0<a> [5 fire damage]');
    expect(def[2]).toContain(MessageType.InOvertime);
  });

  it('does not reflect an already reflected attack', () => {
    const d = playerMake('d', { totalStats: { [Stat.PhysicalReflect]: 5 } });
    combatMagicalAttack(game, playerMake('a'), d, {
      damage: 10,
      hasBeenReflected: true,
    });
    expect(n.log).not.toContain('take:a:5');
  });

  it('defaults to physical damage and empty args', () => {
    const d = charMake('d', { totalStats: { physicalResist: 3 } });
    combatMagicalAttack(game, playerMake('a'), d, { damage: 10 });
    expect(n.log).toContain('take:d:7');
    n.log = [];
    combatMagicalAttack(game, playerMake('a'), charMake('d'));
    expect(n.log).toContain('take:d:0');
  });

  it('corrodes an item on acid hits', () => {
    const armor = { uuid: 'arm', mods: {}, itemClass: 'Breastplate' };
    const d = playerMake('d', {
      items: { equipment: { [ItemSlot.Armor]: armor } },
    });
    combatMagicalAttack(game, playerMake('a'), d, {
      damage: 5,
      damageClass: DamageClass.Acid,
    });
    expect(n.log).toContain('cond:arm:10:d');
  });
});

describe('combatOnesidedDamageDeal', () => {
  const args = {
    damage: 10,
    damageClass: DamageClass.Fire,
    damageMessage: 'You burn',
  };

  it('ignores missing or dead defenders', () => {
    combatOnesidedDamageDeal(game, undefined as unknown as ICharacter, args);
    combatOnesidedDamageDeal(game, charMake('d', { hp: { current: 0 } }), args);
    expect(n.log).toEqual([]);
  });

  it('damages and reports through modified damage', () => {
    const d = charMake('d', {
      totalStats: { fireResist: 4, [Stat.MagicalResist]: 1 },
    });
    combatOnesidedDamageDeal(game, d, {
      ...args,
      overrideSfx: SoundEffect.CombatDie,
    });
    expect(n.log).toEqual([
      'engage:d',
      'take:d:5',
      {
        msg: [
          'd',
          { message: 'You burn [5 fire damage]', sfx: SoundEffect.CombatDie },
          [MessageType.Combat, MessageType.Other, MessageType.Hit],
        ],
      },
    ]);
  });

  it('heals quietly when asked and never engages', () => {
    combatOnesidedDamageDeal(game, charMake('d'), {
      ...args,
      damage: -5,
      suppressIfNegative: true,
    });
    expect(n.log).toEqual(['take:d:-5']);
    combatOnesidedDamageDeal(game, charMake('e'), { ...args, damage: 0 });
    expect(msgs()).toHaveLength(1);
  });

  it('does not engage on zero damage', () => {
    combatOnesidedDamageDeal(game, charMake('d'), { ...args, damage: 0 });
    expect(n.log).not.toContain('engage:d');
  });

  it('kills and announces a player death', () => {
    const d = playerMake('d', { hp: { current: 5 } });
    combatOnesidedDamageDeal(game, d, args);
    expect(n.log.slice(-3)).toEqual([
      {
        msg: [
          'd',
          { message: 'You died!', sfx: SoundEffect.CombatDie },
          [MessageType.Combat, MessageType.Other, MessageType.Kill],
        ],
      },
      {
        radius: [
          'd',
          5,
          {
            message: '%0 was slain!',
            sfx: SoundEffect.CombatDie,
            except: ['d'],
          },
          [
            MessageType.Combat,
            MessageType.NotMe,
            MessageType.Kill,
            MessageType.Player,
          ],
        ],
      },
      'die:d:undefined',
    ]);
  });

  it('uses the kill sound for npc deaths', () => {
    combatOnesidedDamageDeal(game, charMake('d', { hp: { current: 5 } }), args);
    const radius = n.log.find((x: any) => x.radius) as any;
    expect(radius.radius[2].sfx).toBe(SoundEffect.CombatKill);
    expect(radius.radius[3]).toContain(MessageType.NPC);
  });
});

describe('combatPhysicalAttack', () => {
  it('returns the physical result and sets the last target', () => {
    n.physRes = { hit: true };
    const a = charMake('a');
    expect(combatPhysicalAttack(game, a, charMake('d'))).toEqual({ hit: true });
    expect(n.log[0]).toEqual({ phys: ['a', 'd', {}] });
    expect(a.lastTargetUUID).toBe('d');
  });

  it('gives mana on block, dodge and hit for mana-on-hit classes', () => {
    const run = (res: object, baseClass = 'Barbarian') => {
      n.log = [];
      n.physRes = res;
      combatPhysicalAttack(game, charMake('a', { baseClass }), charMake('d'));
      return n.log.filter((x) => `${x}`.startsWith('mana'));
    };
    expect(run({ block: true })).toEqual(['mana:a:5']);
    expect(run({ dodge: true, hit: true })).toEqual(['mana:a:5', 'mana:a:3']);
    expect(run({ hit: true }, 'Mage')).toEqual([]);
    n.settings['character.warriorDodgeRegen'] = 8;
    n.settings['character.warriorHitRegen'] = 9;
    expect(run({ block: true, hit: true })).toEqual(['mana:a:8', 'mana:a:9']);
  });

  it('casts drain and asper from their slash traits', () => {
    n.rolls = [true, true];
    const a = charMake('a', {
      learnedSpells: { Drain: 1, Asper: 1 },
      traits: { DrainSlash: 10, AsperSlash: 20 },
    });
    combatPhysicalAttack(game, a, charMake('d'), { isKick: true });
    expect(n.log.slice(1)).toEqual([
      'roll:10',
      'cast:Drain:a:d',
      'roll:20',
      'cast:Asper:a:d',
    ]);
    n.log = [];
    combatPhysicalAttack(
      game,
      charMake('b', { learnedSpells: { Drain: 1 } }),
      charMake('d'),
    );
    combatPhysicalAttack(
      game,
      charMake('e', { traits: { AsperSlash: 10 } }),
      charMake('d'),
    );
    combatPhysicalAttack(
      game,
      charMake('c', { traits: { DrainSlash: 10 } }),
      charMake('d'),
    );
    expect(has((x) => `${x}`.startsWith('roll'))).toBe(false);
  });
});

describe('combatEffectSend', () => {
  it('plays the effect for the target', () => {
    combatEffectSend(charMake('a'), 'd', 'hit-buff' as any);
    expect(n.log).toEqual([
      {
        tx: [
          'a',
          GameServerResponse.PlayCFX,
          { defenderUUID: 'd', effect: 'hit-buff' },
        ],
      },
    ]);
  });
});

describe('combatDamageModify', () => {
  const modify = (a: ICharacter | undefined, d: ICharacter, args: object) =>
    combatDamageModify(a, d, {
      damage: 100,
      damageClass: DamageClass.Fire,
      ...args,
    } as any);

  it('boosts magic by class and magical percent, then resists', () => {
    const a = charMake('a', {
      totalStats: { fireBoostPercent: 10, [Stat.MagicalBoostPercent]: 10 },
    });
    const d = charMake('d', {
      totalStats: { fireResist: 5, [Stat.MagicalResist]: 3 },
    });
    expect(modify(a, d, {})).toBe(113);
    expect(modify(a, d, { isMelee: true })).toBe(95);
    expect(modify(undefined, d, {})).toBe(92);
  });

  it('divides the magical boost by one hundred', () => {
    const a = charMake('a', { totalStats: { [Stat.MagicalBoostPercent]: 10 } });
    expect(modify(a, charMake('d'), { damage: 990 })).toBe(1089);
  });

  it('skips magic resist for gm and sonic damage', () => {
    const d = charMake('d', { totalStats: { [Stat.MagicalResist]: 3 } });
    expect(modify(undefined, d, { damageClass: DamageClass.GM })).toBe(100);
    expect(modify(undefined, d, { damageClass: DamageClass.Sonic })).toBe(100);
  });

  it('never resists below zero and boosts heals', () => {
    const d = charMake('d', { totalStats: { fireResist: 500 } });
    expect(modify(undefined, d, {})).toBe(0);
    const a = charMake('a', { totalStats: { [Stat.HealingBoostPercent]: 50 } });
    expect(modify(a, d, { damage: -10 })).toBe(-15);
    expect(modify(undefined, d, { damage: -10 })).toBe(-10);
  });

  it('scales by damage factor, runs incoming effects and floors', () => {
    const a = charMake('a', { totalStats: { [Stat.DamageFactor]: 1.5 } });
    n.incoming = (args) => args.damage / 4;
    expect(modify(a, charMake('d'), { damage: 15, isMelee: true })).toBe(5);
    n.incoming = () => NaN;
    expect(modify(a, charMake('d'), {})).toBe(0);
  });
});

describe('combatDamageDeal', () => {
  const deal = (a: ICharacter | undefined, d: ICharacter, args: object = {}) =>
    combatDamageDeal(game, a, d, {
      damage: 10,
      damageClass: DamageClass.Physical,
      ...args,
    } as any);

  it('ignores the dead and NaN damage', () => {
    deal(charMake('a'), charMake('d', { hp: { current: 0 } }));
    deal(charMake('a'), charMake('d'), { damage: NaN });
    expect(n.log).toEqual([]);
  });

  it('multiplies npc on npc violence', () => {
    deal(charMake('a'), charMake('d'));
    expect(n.log).toContain('take:d:50');
    n.settings['combat.npcViolenceMultiplier'] = 2;
    deal(playerMake('p'), charMake('e'));
    deal(charMake('a'), charMake('f'));
    expect(n.log).toContain('take:e:10');
    expect(n.log).toContain('take:f:20');
  });

  it('does not multiply npc heals on npcs', () => {
    deal(charMake('a'), charMake('d'), { damage: -10 });
    expect(n.log).toContain('take:d:-10');
  });

  it('does not multiply npc damage against players', () => {
    deal(charMake('a'), playerMake('p'));
    expect(n.log).toContain('take:p:10');
  });

  it('reflects physical and magical damage once', () => {
    const p = playerMake('p');
    const d = playerMake('d', {
      totalStats: { [Stat.PhysicalReflect]: 3, [Stat.MagicalReflect]: 50 },
    });
    deal(p, d);
    expect(n.log.slice(0, 3)).toEqual([
      {
        msg: [
          'p',
          expect.objectContaining({
            message: '%0 reflected your attack!<d> [3 physical damage]',
          }),
          expect.anything(),
        ],
      },
      'agro:d:p:3',
      'take:p:3',
    ]);
    n.log = [];
    deal(p, d, { damageClass: DamageClass.Fire });
    expect(n.log).toContain('take:p:10');
    n.log = [];
    deal(p, d, { hasBeenReflected: true });
    expect(n.log).not.toContain('take:p:3');
    expect(n.log).not.toContain('outgoing:p:d');
  });

  it('tells the attacker about a zero hit and adds a point of agro', () => {
    const w = { name: 'Sword', uuid: 'w' } as ISimpleItem;
    deal(playerMake('p'), charMake('d'), { damage: 0, attackerWeapon: w });
    expect(msgs()[0]).toEqual([
      'p',
      {
        message: 'Your attack did no visible damage!',
        logInfo: {
          type: 'hit-physical',
          uuid: 'p',
          weapon: 'Sword',
          damage: 0,
          monsterName: 'd',
        },
      },
      [MessageType.Combat, MessageType.Self, MessageType.Blocked],
    ]);
    expect(n.log).toContain('agro:d:p:1');
    n.log = [];
    const self = playerMake('s');
    deal(self, self, { damage: 0 });
    expect(msgs()).toEqual([]);
  });

  it('adds no agro for zero damage hits on others', () => {
    deal(playerMake('p'), charMake('d'), { damage: 0 });
    expect(n.log).not.toContain('agro:p:d:0');
  });

  it('only tells npc ai about damage', () => {
    deal(playerMake('a'), playerMake('d'), { damage: 3 });
    expect(n.log).not.toContain('ai:3:a');
  });

  it('formats attacker and defender messages with sfx and log info', () => {
    const w = {
      name: 'Gun',
      uuid: 'w',
      itemClass: 'Blunderbuss',
    } as unknown as ISimpleItem;
    deal(playerMake('p'), playerMake('d'), {
      attackerWeapon: w,
      isMelee: true,
      attackerDamageMessage: 'You shoot %0',
      defenderDamageMessage: '%0 shoots you',
    });
    const [atk, def] = msgs();
    expect(atk).toEqual([
      'p',
      {
        message: 'You shoot %0<d> [10 physical damage]',
        sfx: SoundEffect.CombatSpecialBlunderbuss,
        logInfo: {
          type: 'damage',
          uuid: 'p',
          weapon: 'Blunderbuss',
          damage: 10,
          monsterName: 'd',
        },
      },
      [
        MessageType.Combat,
        MessageType.Self,
        MessageType.Hit,
        MessageType.Melee,
      ],
    ]);
    expect(def).toEqual([
      'd',
      {
        message: '%0 shoots you<p> [10 physical damage]',
        logInfo: {
          type: 'damage',
          uuid: 'p',
          weapon: 'Blunderbuss',
          damage: 10,
          monsterName: 'p',
        },
      },
      [
        MessageType.Combat,
        MessageType.Other,
        MessageType.Hit,
        MessageType.Melee,
      ],
    ]);
  });

  it('picks sfx by weapon, melee, heal and attack number', () => {
    const sfx = (
      args: object,
      a = playerMake('p'),
      d: ICharacter = playerMake('d'),
    ) => {
      n.log = [];
      deal(a, d, { attackerDamageMessage: 'x', ...args });
      return msgs()[0][1].sfx;
    };
    expect(sfx({ isMelee: true })).toBe(SoundEffect.CombatHitMelee);
    expect(sfx({})).toBe(SoundEffect.CombatHitSpell);
    expect(sfx({ damage: -5, isHeal: true })).toBeUndefined();
    expect(sfx({ damage: -1 })).toBeUndefined();
    expect(sfx({ attackNum: 1 })).toBeUndefined();
    expect(sfx({ attackNum: 0 })).toBe(SoundEffect.CombatHitSpell);
    expect(sfx({ customSfx: 'z' })).toBe('z');
    const self = playerMake('s');
    n.log = [];
    deal(self, self, {
      attackerDamageMessage: 'x',
      defenderDamageMessage: 'y',
      isHeal: true,
      damage: -4,
      damageClass: DamageClass.Heal,
    });
    expect(msgs()).toEqual([
      [
        's',
        expect.objectContaining({ message: 'x<s> [4 health]' }),
        [
          MessageType.Combat,
          MessageType.Other,
          MessageType.Heal,
          MessageType.Magic,
        ],
      ],
    ]);
  });

  it('logs the damage class when no weapon is used', () => {
    deal(playerMake('p'), playerMake('d'), {
      damageClass: DamageClass.Ice,
      attackerDamageMessage: 'x',
      defenderDamageMessage: 'y',
    });
    expect(msgs().map((m) => m[1].logInfo.weapon)).toEqual(['ice', 'ice']);
    n.log = [];
    deal(undefined, playerMake('d'), {
      damageClass: undefined,
      defenderDamageMessage: 'y',
    });
    expect(msgs()[0][1].logInfo).toEqual({
      type: 'damage',
      uuid: '???',
      weapon: '???',
      damage: 10,
      monsterName: '???',
    });
  });

  it('adds agro, takes damage, runs outgoing effects and tells the ai', () => {
    const a = playerMake('a');
    deal(a, charMake('d'), { damage: 7 });
    expect(n.log).toEqual(['agro:a:d:7', 'take:d:7', 'outgoing:a:d', 'ai:7:a']);
    n.log = [];
    deal(a, charMake('d'), { damage: -7 });
    expect(n.log).toEqual(['take:d:-7', 'outgoing:a:d', 'ai:-7:a']);
    n.log = [];
    deal(a, charMake('d', { map: 'Gone' }), { damage: 2 });
    expect(n.log).toEqual(['agro:a:d:2', 'take:d:2', 'outgoing:a:d']);
  });

  it('builds up elemental debuffs from the source', () => {
    n.settings.combat = {
      buildUpDecay: 4,
      buildUpCurrent: 6,
      buildUpMax: 100,
      buildUpScale: 2,
    };
    const a = playerMake('a');
    deal(a, playerMake('d'), { damageClass: DamageClass.Fire });
    expect(n.log).toContainEqual({
      effect: [
        'd',
        'a',
        'BuildupHeat',
        {
          effect: {
            extra: { buildUpDecay: 4, buildUpCurrent: 31, buildUpMax: 106 },
          },
        },
      ],
    });
    n.log = [];
    n.settings.combat = {};
    deal(undefined, playerMake('d'), { damageClass: DamageClass.Lightning });
    expect(n.log).toContainEqual({
      effect: [
        'd',
        '',
        'BuildupElectricity',
        {
          effect: {
            extra: { buildUpDecay: 3, buildUpCurrent: 30, buildUpMax: 230 },
          },
        },
      ],
    });
  });

  it('maps each element to its buildup and skips blocked ones', () => {
    n.settings.combat = {};
    const buildup = (damageClass: DamageClass, effects = {}, damage = 5) => {
      n.log = [];
      deal(undefined, playerMake('d', { effects }), { damageClass, damage });
      return (n.log.find((x: any) => x.effect) as any)?.effect[2];
    };
    expect(buildup(DamageClass.Energy)).toBe('BuildupEnergy');
    expect(buildup(DamageClass.Ice)).toBe('BuildupChill');
    expect(buildup(DamageClass.Acid)).toBe('BuildupAcid');
    expect(buildup(DamageClass.Water)).toBe('BuildupWater');
    expect(buildup(DamageClass.Physical)).toBeUndefined();
    expect(buildup(DamageClass.Fire, {}, 0)).toBeUndefined();
    expect(buildup(DamageClass.Fire, { Burning: {} })).toBeUndefined();
    expect(buildup(DamageClass.Fire, { RecentlyBurned: {} })).toBeUndefined();
    expect(buildup(DamageClass.Fire, { BuildupHeat: {} })).toBeUndefined();
    expect(buildup(DamageClass.Ice, { Frozen: {} })).toBeUndefined();
    expect(buildup(DamageClass.Fire, { Frozen: {} })).toBe('BuildupHeat');
    expect(buildup(DamageClass.Energy, { Overcharged: {} })).toBeUndefined();
    expect(
      buildup(DamageClass.Energy, { RecentlyOvercharged: {} }),
    ).toBeUndefined();
    expect(
      buildup(DamageClass.Water, { RecentlySuffocated: {} }),
    ).toBeUndefined();
    expect(
      buildup(DamageClass.Lightning, { RecentlyShocked: {} }),
    ).toBeUndefined();
    expect(buildup(DamageClass.Acid, { RecentlyCorroded: {} })).toBeUndefined();
    expect(buildup(DamageClass.Ice, { RecentlyChilled: {} })).toBeUndefined();
  });

  it('announces a kill, kills and dies', () => {
    const a = playerMake('a');
    const d = charMake('d', { hp: { current: 5 } });
    deal(a, d);
    expect(n.log.slice(-5)).toEqual([
      {
        radius: [
          'd',
          4,
          {
            message: '%0 was killed by %1!',
            sfx: SoundEffect.CombatKill,
            except: ['d', 'a'],
          },
          [
            MessageType.Combat,
            MessageType.NotMe,
            MessageType.Kill,
            MessageType.NPC,
          ],
        ],
      },
      {
        msg: [
          'a',
          {
            message: 'You killed %0!<d>',
            sfx: SoundEffect.CombatKill,
            setTarget: null,
            overrideIfOnly: 'd',
          },
          undefined,
        ],
      },
      {
        msg: [
          'd',
          {
            message: 'You were killed by %0!<a>',
            setTarget: null,
            sfx: SoundEffect.CombatDie,
          },
          [MessageType.Combat, MessageType.Other, MessageType.Kill],
        ],
      },
      'kill:a:d',
      'die:d:a',
    ]);
  });

  it('keeps the target on multi-attack kills and names resource kills', () => {
    const verb = (name: string, attackNum?: number) => {
      n.log = [];
      const d = charMake('d', {
        name,
        hp: { current: 1 },
        allegiance: Allegiance.NaturalResource,
      });
      deal(playerMake('a'), d, { attackNum });
      return (n.log.find((x: any) => x.msg && x.msg[0] === 'a') as any).msg[1];
    };
    expect(verb('oak tree').message).toBe('You took down %0!<oak tree>');
    expect(verb('iron vein', 0)).toEqual({
      message: 'You smashed %0!<iron vein>',
      sfx: SoundEffect.CombatKill,
    });
    expect(verb('bush').message).toBe('You shredded %0!<bush>');
    n.log = [];
    deal(playerMake('a'), playerMake('p', { hp: { current: 1 } }));
    expect((n.log.find((x: any) => x.radius) as any).radius[2].sfx).toBe(
      SoundEffect.CombatDie,
    );
  });

  it('announces a death without an attacker', () => {
    const d = playerMake('d', { hp: { current: 5 } });
    deal(undefined, d);
    expect(n.log.slice(-3)).toEqual([
      {
        radius: [
          'd',
          4,
          {
            message: 'd was killed!',
            sfx: SoundEffect.CombatDie,
            except: ['d'],
          },
          [MessageType.Combat, MessageType.Self, MessageType.Kill],
        ],
      },
      {
        msg: [
          'd',
          {
            message: 'You were killed!',
            sfx: SoundEffect.CombatDie,
            setTarget: null,
          },
          [MessageType.Combat, MessageType.Other, MessageType.Kill],
        ],
      },
      'die:d:undefined',
    ]);
    n.log = [];
    deal(undefined, charMake('n', { hp: { current: 5 } }));
    expect((n.log.find((x: any) => x.radius) as any).radius[2].sfx).toBe(
      SoundEffect.CombatKill,
    );
  });
});

describe('combatItemDamageRandom', () => {
  it('damages a random worn item, never potions, ammo or broken gear', () => {
    const items = {
      [ItemSlot.Potion]: { uuid: 'pot', mods: {} },
      [ItemSlot.Ammo]: { uuid: 'ammo', mods: {} },
      [ItemSlot.Armor]: { uuid: 'arm', mods: {}, itemClass: 'Breastplate' },
      [ItemSlot.Robe1]: { uuid: 'broke', mods: { condition: 0 } },
    };
    combatItemDamageRandom(playerMake('p', { items: { equipment: items } }), 7);
    expect(n.log).toEqual([
      'cond:arm:7:p',
      {
        msg: [
          'p',
          { message: 'Your breastplate takes corrosion damage!' },
          undefined,
        ],
      },
    ]);
  });

  it('hits npcs five times harder and names unknown items', () => {
    combatItemDamageRandom(
      charMake('n', {
        items: {
          equipment: {
            [ItemSlot.Armor]: { uuid: 'x', mods: { condition: 5 } },
          },
        },
      }),
      3,
    );
    expect(n.log).toEqual([
      'cond:x:15:n',
      {
        msg: ['n', { message: 'Your item takes corrosion damage!' }, undefined],
      },
    ]);
  });

  it('never corrodes ammo', () => {
    const equipment = { [ItemSlot.Ammo]: { uuid: 'ammo', mods: {} } };
    combatItemDamageRandom(playerMake('p', { items: { equipment } }), 3);
    expect(n.log).toEqual([]);
  });

  it('does nothing with no damageable items', () => {
    combatItemDamageRandom(
      playerMake('p', {
        items: { equipment: { [ItemSlot.Potion]: { uuid: 'pot', mods: {} } } },
      }),
      3,
    );
    expect(n.log).toEqual([]);
  });
});

describe('combatArrowBounceAttempt', () => {
  it('needs the bouncing arrows trait', () => {
    n.nearby = [charMake('x')];
    combatArrowBounceAttempt(game, charMake('a'), charMake('d'));
    expect(n.log).toEqual([]);
  });

  it('bounces to someone nearby other than the defender', () => {
    const a = charMake('a', { traits: { BouncingArrows: 5 } });
    const d = charMake('d');
    n.nearby = [charMake('x'), d];
    combatArrowBounceAttempt(game, a, d, { isThrow: true });
    expect(n.log[0]).toEqual({ phys: ['a', 'x', { isThrow: true }] });
    n.log = [];
    n.nearby = [d];
    combatArrowBounceAttempt(game, a, d);
    expect(n.log).toEqual([]);
    n.nearby = [charMake('y')];
    combatArrowBounceAttempt(game, a, d);
    expect(n.log[0]).toEqual({ phys: ['a', 'y', {}] });
  });
});
