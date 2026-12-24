import type {
  ICharacter,
  IPlayer,
  IServerGame,
  ISimpleItem,
  PhysicalAttackArgs,
} from '@lotr/interfaces';
import {
  Allegiance,
  DamageClass,
  ItemClass,
  ItemSlot,
  Stat,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  damagePhysicalAttack,
  damagePhysicalSettingsLoad,
} from './damagephysical';

type Item = ISimpleItem & Record<string, unknown>;

const n = vi.hoisted(() => ({
  onDeal: undefined as (() => void) | undefined,
  log: [] as unknown[],
  uni: [] as number[][],
  rand: [] as number[][],
  oneInX: [] as number[],
  oneInXResult: false,
  rolls: [] as boolean[],
  rolled: [] as number[],
  defendAt: -1,
  dark: false,
  settings: {} as Record<string, unknown>,
}));

vi.mock('lodash', async (orig) => {
  const actual = (await orig<{ default: object }>()).default;
  return {
    ...actual,
    random: (a: number, b: number) => {
      n.rand.push([a, b]);
      const block = n.uni.length / 2 - 1;
      return n.uni.length > 0 && block === n.defendAt
        ? Math.min(a, b)
        : Math.max(a, b);
    },
  };
});
vi.mock('@lotr/rng', () => ({
  oneInX: (x: number) => {
    n.oneInX.push(x);
    return n.oneInXResult;
  },
  rollInOneHundred: (x: number) => {
    n.rolled.push(x);
    return n.rolls.shift() ?? false;
  },
  uniformRoll: (a: number, b: number) => {
    n.uni.push([a, b]);
    return a + b;
  },
}));
vi.mock('@lotr/characters', () => ({
  oneToLUK: (c: any) => c.luk ?? 10,
  rollTraitValue: (c: any, t: string) => !!c.rollTraits?.[t],
  canGainSkillFromTarget: (d: any) => !d.noSkill,
  engageInCombat: (c: ICharacter) => n.log.push(`engage:${c.uuid}`),
  getSkillLevel: (c: any, s: string) => c.skillLevels[s] ?? 0,
  getStat: (c: ICharacter, s: Stat) => c.totalStats[s] ?? 0,
  isDead: (c: ICharacter) => c.hp.current <= 0,
  isPlayer: (c: any) => !!c.username,
  isUtilizingMartialWeapon: (c: any) => !!c.martial,
  mana: (c: ICharacter, v: number) => n.log.push(`mana:${c.uuid}:${v}`),
  manaDamage: (c: ICharacter, v: number) =>
    n.log.push(`manaDamage:${c.uuid}:${v}`),
}));
vi.mock('@lotr/exp', () => ({
  calcSkillLevelForCharacter: (c: any, s: string) => c.skillLevels[s] ?? 0,
}));
vi.mock('@lotr/content', () => {
  const tier = (base: number) => ({
    damage: [base, base * 10, base * 20],
    variance: { min: 10, max: 50 },
    scaling: [1, 2, 3],
    bonus: [0, 5, 10],
    weakPercent: 20,
    strongPercent: 30,
  });
  const playerTiers = {
    Mace: tier(1),
    Longsword: tier(2),
    Dagger: tier(3),
    Hands: tier(4),
    Boots: tier(5),
    Shield: tier(6),
    Greatsword: tier(7),
    Gloves: tier(8),
    Claws: tier(9),
  };
  const get = (item: any, prop: string) => item?.[prop];
  return {
    coreStatDamageMultipliers: () => ({
      str: [1, 1.5, 2, 2.5],
      dex: [1, 3, 4, 5],
    }),
    coreWeaponTiers: () => playerTiers,
    coreWeaponTiersNPC: () => ({ ...playerTiers, Mace: tier(100) }),
    effectExists: (name: string) => name.startsWith('Effect'),
    getHandsItem: () => ({
      name: 'hands',
      uuid: 'hands',
      itemClass: 'Hands',
      type: 'martial',
      tier: 1,
      mods: {},
    }),
    isShield: (item: any) => item?.itemClass === 'Shield',
    isWeapon: (item: any) => !!item?.isWeapon,
    itemCanGetBenefitsFrom: (_: unknown, item: any) => !item?.noBenefit,
    itemCreate: (name: string) => ({
      name,
      encrustGive: { strikeEffect: { name: 'SpellEncrust', potency: 3 } },
    }),
    itemIsBroken: (item: any) => !!item?.broken,
    itemIsOwnedAndUnbroken: (_: unknown, item: any) => !item?.broken,
    itemPropertiesGet: (item: any, props: string[]) =>
      Object.fromEntries(props.map((p) => [p, get(item, p)])),
    itemPropertyGet: get,
    itemPropertySet: (item: any, prop: string, value: unknown) => {
      item[prop] = value;
    },
    settingClassConfigGet: (cls: string) =>
      cls === 'Warrior' ? 'Rage' : 'Mana',
    settingGameGet: (cat: string, key: string) => n.settings[`${cat}.${key}`],
    traitHasLearned: (c: any, t: string) => !!c.allTraits[t],
    traitLevel: (c: any, t: string) => c.allTraits[t] ?? 0,
    traitLevelValue: (c: any, t: string) => c.allTraits[t] ?? 0,
  };
});
vi.mock('@lotr/effects', () => ({
  getEffect: (c: any, name: string) => c.effects[name],
  hasEffect: (c: any, name: string) => !!c.effects[name],
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (c: ICharacter, src: any, name: string, opts: unknown) =>
    n.log.push({ effect: [c.uuid, src?.uuid ?? src, name, opts] }),
  effectRemove: (c: ICharacter, eff: any) =>
    n.log.push(`effectRemove:${c.uuid}:${eff.effectName}`),
}));
vi.mock('@lotr/equipment', () => ({
  equipmentSlotSet: (c: ICharacter, slot: ItemSlot, item?: ISimpleItem) => {
    n.log.push(`slot:${c.uuid}:${slot}:${item?.uuid}`);
    (c.items.equipment as any)[slot] = item;
  },
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (c: ICharacter, opts: any, types?: unknown) =>
    n.log.push({ msg: [c.uuid, opts, types] }),
  messageSendLogToRadius: (c: ICharacter, r: number, opts: any) =>
    n.log.push({ radius: [c.uuid, r, opts.message] }),
}));
vi.mock('@lotr/visibility', () => ({
  darknessIsDarkAt: () => n.dark,
  visibilityCanHide: (c: any) => !!c.canHide,
  visibilityCanSeeThroughStealthOf: (_: unknown, a: any) => !a.invisible,
}));
vi.mock('@lotr/world', () => ({
  worldItemDropLocationGet: (c: ICharacter, x: number, y: number) => ({
    x: x + 1,
    y: y + 1,
    state: {
      addItemToGround: (gx: number, gy: number, item: ISimpleItem) =>
        n.log.push(`ground:${gx}:${gy}:${item.uuid}`),
    },
  }),
}));
vi.mock('./agro', () => ({
  agroAdd: (a: ICharacter, d: ICharacter, v: number) =>
    n.log.push(`agro:${a.uuid}:${d.uuid}:${v}`),
}));
vi.mock('./movement', () => ({
  movementFaceTowards: (a: ICharacter, d: ICharacter) =>
    n.log.push(`face:${a.uuid}:${d.uuid}`),
}));
vi.mock('./itemcondition', () => ({
  itemConditionACModifierGet: (item: any) => item.acMod ?? 0,
  itemConditionLose: (item: ISimpleItem, v: number, c: ICharacter) =>
    n.log.push(`cond:${item.uuid}:${v}:${c.uuid}`),
}));
vi.mock('./playerskill', () => ({
  playerSkillFlag: (p: IPlayer, skills: string[]) =>
    n.log.push(`flag:${p.uuid}:${skills.join(',')}`),
  playerSkillGainCurrent: (p: IPlayer, v: number) =>
    n.log.push(`gain:${p.uuid}:${v}`),
}));
vi.mock('./spellcast', () => ({
  spellCast: (
    _: unknown,
    spell: string,
    a: ICharacter | undefined,
    d: ICharacter,
    opts: unknown,
  ) => n.log.push({ cast: [spell, a?.uuid, d.uuid, opts] }),
}));
vi.mock('./combat', () => ({
  combatDamageDeal: (_: unknown, a: ICharacter, d: ICharacter, args: any) => {
    n.log.push({ deal: [a.uuid, d.uuid, args] });
    n.onDeal?.();
  },
  combatDamageModify: (_: unknown, __: unknown, args: any) => args.damage,
  combatEffectSend: (a: ICharacter, uuid: string, eff: string) =>
    n.log.push(`cfx:${a.uuid}:${uuid}:${eff}`),
}));

const game = {} as unknown as IServerGame;

function itemMake(uuid: string, extra: Record<string, unknown> = {}): Item {
  return { name: uuid, uuid, mods: {}, ...extra } as Item;
}

const mace = () =>
  itemMake('mace', { itemClass: 'Mace', type: 'mace', tier: 1 });

function charMake(uuid: string, extra: Record<string, unknown> = {}) {
  return {
    uuid,
    name: uuid,
    map: 'Town',
    x: 5,
    y: 5,
    level: 5,
    baseClass: 'Mage',
    allegiance: Allegiance.Enemy,
    hp: { current: 100, minimum: 0, maximum: 100 },
    mp: { current: 50, minimum: 0, maximum: 100 },
    totalStats: {},
    effects: {},
    allTraits: {},
    skillLevels: {},
    agro: {},
    items: { equipment: {} },
    ...extra,
  } as unknown as ICharacter;
}

const attackerMake = (extra: Record<string, unknown> = {}) =>
  charMake('a', {
    username: 'a',
    totalStats: { [Stat.STR]: 2 },
    items: { equipment: { [ItemSlot.RightHand]: mace() } },
    ...extra,
  });

const attack = (a: ICharacter, d: ICharacter, args: PhysicalAttackArgs = {}) =>
  damagePhysicalAttack(game, a, d, args);

const dealt = () =>
  (n.log.find((x: any) => x.deal) as any)?.deal[2] as Record<string, any>;
const msgs = (uuid: string) =>
  n.log
    .filter((x: any) => x.msg && x.msg[0] === uuid)
    .map((x: any) => x.msg[1].message);
const has = (s: string) => n.log.includes(s);

beforeEach(() => {
  Object.assign(n, {
    onDeal: undefined,
    log: [],
    uni: [],
    rand: [],
    oneInX: [],
    oneInXResult: false,
    rolls: [],
    rolled: [],
    defendAt: -1,
    dark: false,
    settings: {},
  });
  damagePhysicalSettingsLoad();
});

describe('damagePhysicalAttack damage', () => {
  it('hits for tier damage scaled by skill, stat, variance and bonus', () => {
    const res = attack(attackerMake(), charMake('d'));
    expect(res).toEqual({ hit: true, damage: 65, damageType: 'physical' });
    expect(n.rand.slice(0, 2)).toEqual([
      [10, 50],
      [0, 5],
    ]);
    expect(n.rolled.slice(0, 3)).toEqual([20, 30, 50]);
    expect(dealt()).toEqual({
      damage: 65,
      damageClass: 'physical',
      isMelee: true,
      attackerDamageMessage: 'Your attack was a successful strike!',
      defenderDamageMessage: 'a hits with a mace!',
      attackerWeapon: expect.objectContaining({ uuid: 'mace' }),
      isRanged: false,
      isWeak: false,
      isStrong: false,
      isAttackerVisible: true,
      attackNum: 0,
    });
    expect(n.log).toContain('cfx:a:d:hit-mid');
    expect(n.log).toContain('gain:a:1');
  });

  it('adds variance rolls on strong hits and drops them on weak ones', () => {
    n.rolls = [false, true, true];
    expect(attack(attackerMake(), charMake('d')).damage).toBe(105);
    expect(dealt().attackerDamageMessage).toBe(
      'Your attack left a grievous wound!',
    );
    expect(has('cfx:a:d:hit-max')).toBe(true);
    n.log = [];
    n.rolls = [true, false, false];
    expect(attack(attackerMake(), charMake('d')).damage).toBe(45);
    expect(dealt().attackerDamageMessage).toBe(
      'Your attack was a grazing blow!',
    );
    expect(has('cfx:a:d:hit-min')).toBe(true);
  });

  it('lets sterling armor nullify a grazing blow', () => {
    n.rolls = [true, false, false];
    const d = charMake('d', { rollTraits: { SterlingArmor: true } });
    expect(attack(attackerMake(), d)).toEqual({ noDamage: true });
    expect(dealt().attackerDamageMessage).toBe('');
  });

  it('uses luck and swashbuckler for strong and weak chances', () => {
    attack(
      attackerMake({ luk: 25, allTraits: { Swashbuckler: 0.25 } }),
      charMake('d'),
    );
    expect(n.rolled.slice(0, 3)).toEqual([15, 30, 65]);
    n.rolled = [];
    attack(attackerMake({ allTraits: { Swashbuckler: 2 } }), charMake('d'));
    expect(n.rolled[0]).toBe(0);
  });

  it('reads the variance settings', () => {
    n.settings['combat.attackVarianceBaseBonusRolls'] = 2;
    n.settings['combat.attackVarianceStrongBonusRolls'] = 1;
    n.settings['combat.strongAttackBaseChance'] = 40;
    n.settings['combat.weakAttackLuckReduction'] = 5;
    damagePhysicalSettingsLoad();
    expect(attack(attackerMake(), charMake('d')).damage).toBe(85);
    expect(n.rolled[2]).toBe(45);
    n.rolls = [false, true, true];
    expect(attack(attackerMake(), charMake('d')).damage).toBe(105);
  });

  it('adds weapon damage rolls, ammo tier and strong shots for shooters', () => {
    const a = attackerMake({
      totalStats: { [Stat.STR]: 2, [Stat.WeaponDamageRolls]: 1 },
      allTraits: { StrongShots: 1 },
    });
    a.items.equipment[ItemSlot.RightHand] = itemMake('bow', {
      itemClass: 'Mace',
      type: 'mace',
      tier: 1,
      canShoot: true,
    });
    a.items.equipment[ItemSlot.Ammo] = itemMake('arrow', { tier: 2, shots: 5 });
    attack(a, charMake('d'));
    expect(n.rand.filter((r) => r[0] === 10)).toHaveLength(5);
    expect((a.items.equipment[ItemSlot.Ammo] as Item).shots).toBe(4);
  });

  it('adds the wand tier as bonus rolls', () => {
    const a = attackerMake();
    a.items.equipment[ItemSlot.Ammo] = itemMake('wand', {
      itemClass: ItemClass.Wand,
      tier: 2,
      damageClass: DamageClass.Fire,
    });
    attack(a, charMake('d'));
    expect(n.rand.filter((r) => r[0] === 10)).toHaveLength(3);
    expect(dealt().damageClass).toBe(DamageClass.Fire);
  });

  it('treats only reputations below the threshold as summons', () => {
    const npc = attackerMake({
      username: undefined,
      allegianceReputation: { [Allegiance.Enemy]: -10000 },
    });
    expect(attack(npc, charMake('d')).damage).toBe(6005);
  });

  it('defaults to tier one and treats missing tiers as a normal hit', () => {
    const a = attackerMake();
    delete (a.items.equipment[ItemSlot.RightHand] as Item).tier;
    expect(attack(a, charMake('d')).damage).toBe(65);
    n.log = [];
    (a.items.equipment[ItemSlot.RightHand] as Item).itemClass = 'Nothing';
    expect(attack(a, charMake('d'))).toEqual({ noDamage: true });
    expect(has('cfx:a:d:hit-mid')).toBe(true);
  });

  it('needs the strong roll for strong hits and the weak roll for weak ones', () => {
    n.rolls = [true, true, true];
    expect(attack(attackerMake(), charMake('d')).damage).toBe(105);
    n.rolls = [false, true, false];
    expect(attack(attackerMake(), charMake('d')).damage).toBe(65);
  });

  it('caps the skill bonus at the last tier', () => {
    expect(
      attack(attackerMake({ skillLevels: { mace: 5 } }), charMake('d')).damage,
    ).toBe(100);
  });

  it('uses npc tiers for npcs but player tiers for player summons', () => {
    const npc = attackerMake({ username: undefined });
    expect(attack(npc, charMake('d')).damage).toBe(6005);
    const summon = attackerMake({
      username: undefined,
      allegianceReputation: { [Allegiance.Enemy]: -10001 },
    });
    expect(attack(summon, charMake('d')).damage).toBe(65);
  });

  it('applies tier traits and grip swaps', () => {
    const dmg = (
      traits: object,
      item: Record<string, unknown>,
      left?: Item,
    ) => {
      n.rand = [];
      const a = attackerMake({ allTraits: traits });
      a.items.equipment[ItemSlot.RightHand] = itemMake('w', {
        type: 'mace',
        tier: 1,
        ...item,
      });
      if (left) a.items.equipment[ItemSlot.LeftHand] = left;
      return attack(a, charMake('d')).damage;
    };
    expect(dmg({ FirmGrip: 1 }, { itemClass: 'Mace' })).toBe(125);
    expect(dmg({ FirmGrip: 1 }, { itemClass: 'Mace', twoHanded: true })).toBe(
      65,
    );
    expect(dmg({ FirmGrip: 1 }, { itemClass: 'Mace' }, itemMake('l'))).toBe(65);
    expect(dmg({ ThiefGrip: 1 }, { itemClass: 'Dagger' })).toBe(125);
    expect(dmg({ ThiefGrip: 1 }, { itemClass: 'Shortsword' })).toBe(125);
    expect(dmg({}, { itemClass: 'Dagger' })).toBe(185);
    expect(dmg({ SmashingBoard: 1 }, { itemClass: 'Shield' })).toBe(65);
    expect(dmg({}, { itemClass: 'Shield' })).toBe(365);
    expect(dmg({}, { itemClass: 'Nothing' })).toBe(undefined);
    expect(dmg({}, { itemClass: undefined })).toBe(65);
  });

  it('adds brass knuckles to hand tiers', () => {
    const a = attackerMake({ allTraits: { BrassKnuckles: 1 } });
    a.items.equipment[ItemSlot.RightHand] = undefined;
    expect(attack(a, charMake('d')).damage).toBe(485);
    expect(dealt().defenderDamageMessage).toBe('a punches you!');
    const gloves = { [ItemClass.Gloves]: 485, [ItemClass.Claws]: 545 };
    for (const [itemClass, damage] of Object.entries(gloves)) {
      a.items.equipment[ItemSlot.Hands] = itemMake('h', {
        itemClass,
        type: 'martial',
        tier: 0,
      });
      expect(attack(a, charMake('d')).damage).toBe(damage);
    }
    a.allTraits = {};
    expect(attack(a, charMake('d')).damage).toBe(59);
  });

  it('scales ranged weapons by dex and extends reach for two handers', () => {
    const a = attackerMake({ totalStats: { [Stat.STR]: 2, [Stat.DEX]: 1 } });
    a.items.equipment[ItemSlot.RightHand] = itemMake('gs', {
      itemClass: 'Greatsword',
      type: 'mace',
      tier: 1,
      twoHanded: true,
      attackRange: 1,
    });
    expect(attack(a, charMake('d')).damage).toBe(425);
    a.allTraits = { ExtendedReach: 3 };
    expect(attack(a, charMake('d')).damage).toBe(635);
  });

  it('adds int to the scaling stat with strong mind', () => {
    const a = attackerMake({
      totalStats: { [Stat.STR]: 0, [Stat.INT]: 2 },
      allTraits: { StrongMind: 1 },
    });
    expect(attack(a, charMake('d')).damage).toBe(65);
  });

  it('boosts physical damage and mitigates by level difference', () => {
    const a = attackerMake({
      totalStats: { [Stat.STR]: 2, [Stat.PhysicalBoostPercent]: 10 },
    });
    expect(attack(a, charMake('d')).damage).toBe(71);
    const mit = (level: number, mitigation: number) =>
      attack(
        attackerMake({ level }),
        charMake('d', { totalStats: { [Stat.Mitigation]: mitigation } }),
      ).damage;
    expect(mit(5, 20)).toBe(52);
    expect(mit(15, 20)).toBe(59);
    expect(mit(30, 20)).toBe(59);
    expect(mit(-25, 20)).toBe(46);
    expect(mit(5, 90)).toBe(17);
  });

  it('reads the mitigation settings', () => {
    n.settings['combat.levelDifferenceRange'] = 2;
    n.settings['combat.levelDifferenceMultiplier'] = 10;
    n.settings['combat.mitigationMax'] = 50;
    damagePhysicalSettingsLoad();
    const d = charMake('d', { totalStats: { [Stat.Mitigation]: 60 } });
    expect(attack(attackerMake({ level: 15 }), d).damage).toBe(34);
    expect(attack(attackerMake(), d).damage).toBe(33);
  });

  it('multiplies damage for backstabs, shield force and the damage mult', () => {
    const a = attackerMake({
      allTraits: { BetterBackstab: 0.5, ShieldForce: 1 },
    });
    expect(
      attack(a, charMake('d'), { isBackstab: true, damageMult: 2 }).damage,
    ).toBe(260);
    a.items.equipment[ItemSlot.LeftHand] = itemMake('sh', {
      itemClass: 'Shield',
    });
    expect(attack(a, charMake('d')).damage).toBe(130);
  });

  it('needs a shield in the offhand for shield force', () => {
    const a = attackerMake({ allTraits: { ShieldForce: 1 } });
    a.items.equipment[ItemSlot.LeftHand] = mace();
    expect(attack(a, charMake('d')).damage).toBe(65);
  });

  it('enrages rage users with enough resource', () => {
    n.rolls = [false, false, false, true];
    const a = attackerMake({
      baseClass: 'Warrior',
      allTraits: { ConsumingRage: 1 },
    });
    a.mp.current = 31;
    expect(attack(a, charMake('d')).damage).toBe(78);
    expect(n.rolled[3]).toBe(30);
    expect(has('manaDamage:a:20')).toBe(true);
    expect(dealt().attackerDamageMessage).toBe(
      'Your enraged attack was a successful strike!',
    );
    n.log = [];
    n.rolled = [];
    a.mp.current = 30;
    attack(a, charMake('d'));
    expect(n.rolled).toHaveLength(3);
    a.baseClass = 'Mage' as any;
    a.mp.current = 50;
    attack(a, charMake('d'));
    expect(n.rolled).toHaveLength(6);
  });

  it('reduces offhand damage with finesse and a floor', () => {
    const left = (traits = {}) => {
      const a = attackerMake({ allTraits: traits });
      a.items.equipment[ItemSlot.LeftHand] = mace();
      return a;
    };
    const off = (a: ICharacter, args: PhysicalAttackArgs = {}) =>
      attack(a, charMake('d'), { isOffhand: true, ...args }).damage;
    expect(off(left())).toBe(12);
    expect(off(left({ OffhandFinesse: 0.3 }))).toBe(32);
    expect(off(left(), { offhandMultiplier: 0.5 })).toBe(6);
    n.settings['character.offhandDamageReduction'] = 0.5;
    damagePhysicalSettingsLoad();
    expect(off(left())).toBe(32);
  });

  it('takes the weapon damage class and gives natural resources criticality', () => {
    const a = attackerMake();
    (a.items.equipment[ItemSlot.RightHand] as Item).damageClass =
      DamageClass.Ice;
    const res = attack(
      a,
      charMake('d', { allegiance: Allegiance.NaturalResource, noSkill: true }),
    );
    expect(res).toEqual({ hit: true, damage: 2, damageType: DamageClass.Ice });
    expect(n.uni).toEqual([]);
    expect(has('gain:a:1')).toBe(false);
    n.rolls = [false, true, true];
    expect(
      attack(a, charMake('d', { allegiance: Allegiance.NaturalResource }))
        .damage,
    ).toBe(4);
    n.rolls = [true, false, false];
    expect(
      attack(a, charMake('d', { allegiance: Allegiance.NaturalResource }))
        .damage,
    ).toBe(1);
  });

  it('gains skill divided across attacks', () => {
    attack(attackerMake(), charMake('d'), { numAttacks: 4 });
    expect(has('gain:a:0.25')).toBe(true);
  });
});

describe('damagePhysicalAttack setup', () => {
  it('returns early for the dead', () => {
    expect(
      attack(attackerMake(), charMake('d', { hp: { current: 0 } })),
    ).toEqual({ isDead: true });
    expect(attack(attackerMake({ hp: { current: 0 } }), charMake('d'))).toEqual(
      { isDead: true },
    );
    expect(n.log).toEqual(['face:a:d', 'face:a:d']);
    n.log = [];
    attack(
      attackerMake({ rollTraits: { ShadowDaggers: true } }),
      charMake('d', { hp: { current: 0 } }),
    );
    expect(n.log).toEqual(['face:a:d']);
  });

  it('burns players using gear they cannot benefit from', () => {
    const a = attackerMake();
    (a.items.equipment[ItemSlot.RightHand] as Item).noBenefit = true;
    expect(attack(a, charMake('d'))).toEqual({});
    expect(msgs('a')).toEqual(['You feel a burning sensation in your hands!']);
    const npc = attackerMake({ username: undefined });
    (npc.items.equipment[ItemSlot.RightHand] as Item).noBenefit = true;
    expect(attack(npc, charMake('d')).hit).toBe(true);
  });

  it('engages, adds agro and wears the weapon', () => {
    attack(attackerMake(), charMake('d'));
    expect(n.log.slice(0, 5)).toEqual([
      'engage:a',
      'engage:d',
      'flag:a:mace',
      'agro:a:d:1',
      'cond:mace:1:a',
    ]);
  });

  it('flags secondary, throwing and thievery skills', () => {
    const a = attackerMake({ effects: { Hidden: {} } });
    a.items.equipment[ItemSlot.RightHand] = itemMake('w', {
      itemClass: 'Mace',
      tier: 1,
      secondaryType: 'staff',
    });
    attack(a, charMake('d'), { isThrow: true });
    expect(n.log).toContain('flag:a:martial,staff,throwing,thievery');
    n.log = [];
    attack(attackerMake(), charMake('d'), { isBackstab: true });
    expect(n.log).toContain('flag:a:mace,thievery');
    n.log = [];
    attack(attackerMake({ invisible: true }), charMake('d'));
    expect(n.log).toContain('flag:a:mace,thievery');
    n.log = [];
    attack(attackerMake({ username: undefined }), charMake('d'));
    expect(n.log.some((x) => `${x}`.startsWith('flag'))).toBe(false);
  });

  it('hides attackers in the dark without dark vision', () => {
    n.dark = true;
    attack(attackerMake(), charMake('d'));
    expect(dealt().defenderDamageMessage).toBe('somebody hits with a mace!');
    expect(dealt().isAttackerVisible).toBe(false);
    n.log = [];
    attack(attackerMake(), charMake('d', { effects: { DarkVision: {} } }));
    expect(dealt().defenderDamageMessage).toBe('a hits with a mace!');
  });

  it('backstabs debilitated targets that cannot see the attacker', () => {
    const d = () => charMake('d', { effects: { Debilitate: {} } });
    expect(attack(attackerMake({ invisible: true }), d()).damage).toBe(162);
    expect(attack(attackerMake(), d()).damage).toBe(65);
    expect(
      attack(attackerMake({ invisible: true }), charMake('d')).damage,
    ).toBe(65);
  });

  it('unsheathes shadow daggers into a backstab', () => {
    const a = attackerMake({ rollTraits: { ShadowDaggers: true } });
    expect(attack(a, charMake('d')).damage).toBe(162);
    expect(msgs('a')[0]).toBe('Your shadow daggers unsheathe themselves!');
    n.log = [];
    attack(a, charMake('d'), { isBackstab: true });
    expect(msgs('a')[0]).not.toBe('Your shadow daggers unsheathe themselves!');
  });

  it('does not change the caller args', () => {
    const args = { damageMult: 1 };
    attack(attackerMake(), charMake('d'), args);
    expect(args).toEqual({ damageMult: 1 });
  });

  it('picks the defender message by attack style', () => {
    const style = (args: PhysicalAttackArgs, right?: Item, hands?: Item) => {
      n.log = [];
      const a = attackerMake();
      a.items.equipment[ItemSlot.RightHand] = right;
      if (hands) a.items.equipment[ItemSlot.Hands] = hands;
      attack(a, charMake('d'), args);
      return dealt().defenderDamageMessage;
    };
    expect(style({ isKick: true }, mace())).toBe('a kicks you!');
    expect(style({ isPunch: true }, mace())).toBe('a punches you!');
    expect(
      style(
        {},
        mace(),
        itemMake('c', { itemClass: 'Claws', type: 'martial', tier: 1 }),
      ),
    ).toBe('a hits with a mace!');
    expect(
      style(
        {},
        undefined,
        itemMake('c', { itemClass: 'Claws', type: 'martial', tier: 1 }),
      ),
    ).toBe('a claws you!');
    expect(style({}, itemMake('x', { type: 'mace', tier: 1 }))).toBe(
      'a hits with a item!',
    );
  });

  it('kicks with boots or bare feet', () => {
    const a = attackerMake();
    attack(a, charMake('d'), { isKick: true });
    expect(dealt().attackerWeapon).toEqual({
      name: 'feet',
      uuid: 'feet',
      mods: { itemClass: 'Boots', type: 'martial', tier: 1, condition: 20000 },
    });
    n.log = [];
    a.items.equipment[ItemSlot.Feet] = itemMake('boots', {
      itemClass: 'Boots',
      type: 'martial',
      tier: 1,
    });
    attack(a, charMake('d'), { isKick: true });
    expect(dealt().attackerWeapon.uuid).toBe('boots');
  });
});

describe('damagePhysicalAttack offhand swing', () => {
  const dual = (left: Record<string, unknown>, traits = {}) => {
    const a = attackerMake({ allTraits: traits });
    a.items.equipment[ItemSlot.LeftHand] = itemMake('left', {
      itemClass: 'Mace',
      type: 'mace',
      tier: 1,
      ...left,
    });
    return a;
  };
  const swings = () => n.log.filter((x: any) => x.deal).length;

  it('swings the offhand too when it can', () => {
    attack(dual({ offhand: true }), charMake('d'));
    expect(swings()).toBe(2);
    expect(
      (n.log.filter((x: any) => x.deal)[1] as any).deal[2].attackerWeapon.uuid,
    ).toBe('left');
    expect(n.log[n.log.length - 1]).toBe('face:a:d');
  });

  it('needs an offhand item or trait and both hands full', () => {
    attack(dual({}), charMake('d'));
    expect(swings()).toBe(1);
    n.log = [];
    attack(dual({}, { BalancedGrip: 1 }), charMake('d'));
    expect(swings()).toBe(2);
    n.log = [];
    attack(
      dual({ itemClass: 'Dagger' }, { DaggerExcellence: 1 }),
      charMake('d'),
    );
    expect(swings()).toBe(2);
    n.log = [];
    attack(dual({}, { DaggerExcellence: 1 }), charMake('d'));
    expect(swings()).toBe(1);
    n.log = [];
    const a = dual({ offhand: true });
    a.items.equipment[ItemSlot.RightHand] = undefined;
    attack(a, charMake('d'));
    expect(swings()).toBe(1);
  });

  it('skips the offhand for kicks, punches and non-returning throws', () => {
    for (const args of [
      { isKick: true },
      { isPunch: true },
      { isThrow: true },
    ]) {
      n.log = [];
      attack(dual({ offhand: true }), charMake('d'), args);
      expect(swings()).toBe(1);
    }
    n.log = [];
    attack(dual({ offhand: true, returnsOnThrow: true }), charMake('d'), {
      isThrow: true,
    });
    expect(swings()).toBe(2);
    n.log = [];
    attack(dual({ offhand: true }, { BoomerangArm: 1 }), charMake('d'), {
      isThrow: true,
    });
    expect(swings()).toBe(2);
  });
});

describe('damagePhysicalAttack defense', () => {
  it('scales accuracy with the offhand multiplier and buffs higher level npcs', () => {
    const a = attackerMake({ totalStats: { [Stat.STR]: 2, [Stat.DEX]: 4 } });
    attack(a, charMake('d'), { offhandMultiplier: 2 });
    expect(n.uni[0]).toEqual([11, 9]);
    expect(n.rand[2][1]).toBe(28);
    n.uni = [];
    n.rand = [];
    attack(attackerMake({ username: undefined, level: 8 }), charMake('d'));
    expect(n.uni[0]).toEqual([12, 1]);
    expect(n.rand[2][1]).toBe(14);
  });

  it('hits on an exact zero dodge roll', () => {
    n.defendAt = 0;
    expect(
      attack(attackerMake(), charMake('d'), { accuracyLoss: 12 }).hit,
    ).toBe(true);
    expect(n.rand[2]).toEqual([9, 0]);
  });

  it('floors fractional armor rolls', () => {
    const d = charMake('d', {
      totalStats: { [Stat.Defense]: 2.5, [Stat.ArmorClass]: 3.5 },
    });
    attack(attackerMake(), d);
    expect(n.uni[3]).toEqual([3, 3]);
  });

  it('rolls dodges from scopes', () => {
    const a = attackerMake({
      totalStats: { [Stat.STR]: 2, [Stat.Offense]: 3, [Stat.DEX]: 4 },
      skillLevels: { mace: 2 },
      allTraits: { MartialAcuity: 2 },
    });
    const d = charMake('d', {
      totalStats: { [Stat.Defense]: 6, [Stat.DEX]: 9, [Stat.AGI]: 7 },
    });
    d.items.equipment[ItemSlot.Armor] = itemMake('arm', {
      stats: { [Stat.Mitigation]: 30 },
    });
    attack(a, d);
    expect(n.uni[0]).toEqual([16, 9]);
    expect(n.uni[1]).toEqual([7, 9]);
    expect(n.rand[2]).toEqual([-9, 29]);
  });

  it('dodges with misses messages and martial agility', () => {
    n.defendAt = 0;
    const d = charMake('d', { totalStats: { [Stat.Defense]: 20 } });
    expect(attack(attackerMake(), d)).toEqual({ dodge: true });
    expect(n.rand[2]).toEqual([-11, 12]);
    expect(has('cfx:a:d:block-miss')).toBe(true);
    expect(msgs('a')).toEqual(['You miss!']);
    expect(msgs('d')).toEqual(['a misses!']);
    const miss = (n.log.find((x: any) => x.msg) as any).msg[1];
    expect(miss.sfx).toBe('combat-miss');
    expect(miss.setTarget).toBe('');
    expect(miss.logInfo).toEqual({
      type: 'miss',
      uuid: 'a',
      weapon: 'Mace',
      damage: 0,
      monsterName: 'd',
    });
    n.log = [];
    n.uni = [];
    n.rand = [];
    attack(
      attackerMake(),
      charMake('d', {
        totalStats: { [Stat.Defense]: 20 },
        allTraits: { MartialAgility: 1 },
        items: { equipment: {} },
      }),
    );
    expect(n.rand[2]).toEqual([-32, 12]);
  });

  it('only uses martial agility without a weapon or with learned martial weapons', () => {
    const d = (extra: object) =>
      charMake('d', {
        totalStats: { [Stat.Defense]: 20 },
        allTraits: { MartialAgility: 1 },
        items: { equipment: { [ItemSlot.RightHand]: mace() } },
        ...extra,
      });
    attack(attackerMake(), d({}));
    expect(n.rand[2]).toEqual([-11, 12]);
    n.rand = [];
    n.uni = [];
    attack(
      attackerMake(),
      d({ allTraits: { MartialAgility: 1, MartialWeapons: 1 }, martial: true }),
    );
    expect(n.rand[2]).toEqual([-32, 12]);
  });

  it('never lets martial agility shrink the dodge side', () => {
    const d = (allTraits: object) =>
      charMake('d', {
        totalStats: { [Stat.Defense]: -5 },
        allTraits,
        items: { equipment: {} },
      });
    attack(attackerMake(), d({}));
    const unboosted = n.rand[2];
    n.rand = [];
    n.uni = [];
    attack(attackerMake(), d({ MartialAgility: 1 }));
    expect(n.rand[2]).toEqual(unboosted);
  });

  it('widens the dodge side when the roll is smaller than the dodge bonus', () => {
    const d = (allTraits: object) =>
      charMake('d', {
        totalStats: { [Stat.Defense]: 5 },
        allTraits,
        items: { equipment: {} },
      });
    attack(attackerMake(), d({}));
    expect(n.rand[2]![0]).toBe(4);
    n.rand = [];
    n.uni = [];
    attack(attackerMake(), d({ MartialAgility: 1 }));
    expect(n.rand[2]![0]).toBe(-2);
  });

  it('targets agro holders and skips sfx on multi attacks', () => {
    n.defendAt = 0;
    const d = charMake('d', {
      totalStats: { [Stat.Defense]: 20 },
      agro: { a: 5 },
    });
    attack(attackerMake(), d);
    expect((n.log.find((x: any) => x.msg) as any).msg[1].setTarget).toBe('d');
    n.log = [];
    n.uni = [];
    attack(attackerMake(), d, { attackNum: 1 });
    const m = (n.log.find((x: any) => x.msg) as any).msg[1];
    expect(m.setTarget).toBeUndefined();
    expect(m.sfx).toBeUndefined();
  });

  it('misses out of range unless backstabbing or mugging', () => {
    const far = () => charMake('d', { x: 7 });
    expect(attack(attackerMake(), far(), { attackRange: 1 })).toEqual({
      dodge: true,
    });
    expect(attack(attackerMake(), far(), { attackRange: 2 }).hit).toBe(true);
    expect(
      attack(attackerMake(), far(), { attackRange: 2, isBackstab: true }),
    ).toEqual({ dodge: true });
    expect(
      attack(attackerMake(), far(), { attackRange: 2, isMug: true }),
    ).toEqual({ dodge: true });
  });

  it('spends mirror image charges', () => {
    const image = { effectName: 'MirrorImage', effectInfo: { charges: 2 } };
    const d = charMake('d', { effects: { MirrorImage: image } });
    expect(attack(attackerMake(), d)).toEqual({ dodge: true });
    expect(image.effectInfo.charges).toBe(1);
    expect(has('effectRemove:d:MirrorImage')).toBe(false);
    attack(attackerMake(), d);
    expect(has('effectRemove:d:MirrorImage')).toBe(true);
    const bare = {
      effectName: 'MirrorImage',
      effectInfo: {} as { charges?: number },
    };
    attack(attackerMake(), charMake('e', { effects: { MirrorImage: bare } }));
    expect(bare.effectInfo.charges).toBe(-1);
  });

  it('blocks with armor and wears it', () => {
    n.defendAt = 1;
    const d = charMake('d', {
      totalStats: { [Stat.Defense]: 3, [Stat.ArmorClass]: 4 },
    });
    d.items.equipment[ItemSlot.Armor] = itemMake('arm', { acMod: 2 });
    expect(attack(attackerMake(), d)).toEqual({
      block: true,
      blockedBy: 'armor',
    });
    expect(n.uni[2]).toEqual([11, 1]);
    expect(n.uni[3]).toEqual([4, 6]);
    expect(n.rand[3]).toEqual([-10, 12]);
    expect(has('cfx:a:d:block-armor')).toBe(true);
    expect(msgs('a')).toEqual(['You were blocked by armor!']);
    expect(msgs('d')).toEqual(['a was blocked by your armor!']);
    expect(has('cond:arm:1:d')).toBe(true);
    const m = (n.log.find((x: any) => x.msg) as any).msg[1];
    expect(m.sfx).toBe('combat-block-armor');
    expect(m.logInfo).toEqual({
      type: 'block-armor',
      uuid: 'a',
      weapon: 'Mace',
      damage: 0,
      monsterName: 'd',
    });
  });

  it('prefers outer robes for armor and defaults to a body', () => {
    n.defendAt = 1;
    const d = charMake('d');
    d.items.equipment[ItemSlot.Armor] = itemMake('arm');
    d.items.equipment[ItemSlot.Robe1] = itemMake('r1');
    d.items.equipment[ItemSlot.Robe2] = itemMake('r2', { broken: true });
    attack(attackerMake(), d);
    expect(has('cond:r1:1:d')).toBe(true);
    n.log = [];
    n.uni = [];
    attack(attackerMake(), charMake('e'));
    expect(has('cond:body:1:e')).toBe(true);
  });

  it('blocks with weapons and weapon armor class', () => {
    n.defendAt = 2;
    const d = charMake('d', {
      totalStats: { [Stat.DEX]: 8 },
      skillLevels: { mace: 3 },
    });
    d.items.equipment[ItemSlot.RightHand] = itemMake('dw', {
      itemClass: 'Mace',
      type: 'mace',
      stats: { [Stat.WeaponArmorClass]: 5 },
    });
    const a = attackerMake({ totalStats: { [Stat.STR]: 8 } });
    expect(attack(a, d)).toEqual({ block: true, blockedBy: 'weapon' });
    expect(n.uni[4]).toEqual([11, 3]);
    expect(n.uni[5]).toEqual([6, 6]);
    expect(msgs('a')).toEqual(["You were blocked by d's mace!"]);
    expect(msgs('d')).toEqual(['a was blocked by your mace!']);
    expect(has('cfx:a:d:block-weapon')).toBe(true);
    expect(has('cond:dw:1:d')).toBe(true);
  });

  it('reads blocker stats and the attacker dex for weapon blocks', () => {
    const a = attackerMake({ totalStats: { [Stat.STR]: 8, [Stat.DEX]: 3 } });
    attack(a, charMake('d'));
    expect(n.uni[4]).toEqual([11, 6]);
    expect(n.uni[5]).toEqual([1, 1]);
  });

  it('cannot weapon block with broken or unusable weapons', () => {
    n.defendAt = 2;
    const d = charMake('d');
    d.items.equipment[ItemSlot.RightHand] = itemMake('dw', { broken: true });
    expect(attack(attackerMake(), d).hit).toBe(true);
    n.uni = [];
    const e = charMake('e');
    e.items.equipment[ItemSlot.RightHand] = itemMake('dw', { noBenefit: true });
    expect(attack(attackerMake(), e)).toEqual({
      block: true,
      blockedBy: 'weapon',
    });
    expect(msgs('a')).toContain("You were blocked by e's hands!");
  });

  it('blocks with shields', () => {
    n.defendAt = 3;
    const d = charMake('d', { totalStats: { [Stat.DEX]: 4 } });
    d.items.equipment[ItemSlot.LeftHand] = itemMake('sh', {
      itemClass: 'Shield',
      acMod: 1,
      stats: { [Stat.ArmorClass]: 2, [Stat.Defense]: 3 },
    });
    expect(attack(attackerMake(), d)).toEqual({
      block: true,
      blockedBy: 'shield',
    });
    expect(n.uni[6]).toEqual([11, 1]);
    expect(n.uni[7]).toEqual([6, 2]);
    expect(n.uni[3]).toEqual([1, 1]);
    expect(msgs('a')).toEqual(["You were blocked by d's shield!"]);
    expect(msgs('d')).toEqual(['a was blocked by your shield!']);
    expect(has('cfx:a:d:block-shield')).toBe(true);
    expect(has('cond:sh:1:d')).toBe(true);
    n.log = [];
    n.uni = [];
    (d.items.equipment[ItemSlot.LeftHand] as Item).broken = true;
    expect(attack(attackerMake(), d).hit).toBe(true);
  });

  it('reads shield rolls and sounds', () => {
    n.defendAt = 3;
    const d = charMake('d');
    d.items.equipment[ItemSlot.LeftHand] = itemMake('sh', {
      itemClass: 'Shield',
    });
    attack(attackerMake(), d);
    expect(n.uni[7]).toEqual([1, 1]);
    expect(n.rand[5]).toEqual([12, -2]);
    const m = (n.log.find((x: any) => x.msg) as any).msg[1];
    expect(m.sfx).toBe('combat-block-armor');
    expect(m.setTarget).toBe('');
    expect(m.logInfo).toEqual({
      type: 'block-shield',
      uuid: 'a',
      weapon: 'Mace',
      damage: 0,
      monsterName: 'd',
    });
  });

  it('only adds main gauche for offhand weapons and lets failed rolls through', () => {
    n.defendAt = 3;
    const d = charMake('d', { allTraits: { MainGauche: 2 } });
    d.items.equipment[ItemSlot.LeftHand] = itemMake('oh', {
      itemClass: 'Dagger',
      offhand: true,
    });
    const a = attackerMake({ totalStats: { [Stat.STR]: 8, [Stat.DEX]: 3 } });
    attack(a, d);
    expect(n.uni[6]).toEqual([11, 6]);
    expect(n.uni[7]).toEqual([1, 0]);
    n.uni = [];
    n.defendAt = -1;
    expect(attack(attackerMake(), d).hit).toBe(true);
  });

  it('does not offhand block on an exact zero roll', () => {
    n.defendAt = 3;
    const d = charMake('d');
    d.items.equipment[ItemSlot.LeftHand] = itemMake('oh', {
      itemClass: 'Dagger',
      offhand: true,
      stats: { [Stat.Defense]: -1 },
    });
    expect(attack(attackerMake(), d).hit).toBe(true);
  });

  it('blocks with offhands and main gauche', () => {
    n.defendAt = 3;
    const d = charMake('d', {
      totalStats: { [Stat.DEX]: 4 },
      skillLevels: { dagger: 7 },
      allTraits: { MainGauche: 2 },
    });
    d.items.equipment[ItemSlot.LeftHand] = itemMake('oh', {
      itemClass: 'Dagger',
      type: 'dagger',
      offhand: true,
      isWeapon: true,
      stats: { [Stat.WeaponArmorClass]: 3, [Stat.Defense]: 1 },
    });
    expect(attack(attackerMake(), d)).toEqual({
      block: true,
      blockedBy: 'offhand',
    });
    expect(n.uni[6]).toEqual([11, 1]);
    expect(n.uni[7]).toEqual([7, 3]);
    expect(n.rand[5]).toEqual([12, -10]);
    expect(msgs('a')).toEqual(["You were blocked by d's dagger!"]);
    expect(has('cfx:a:d:block-offhand')).toBe(true);
    expect(has('cond:oh:1:d')).toBe(true);
  });

  it('offhand blocks need the offhand property or balanced grip', () => {
    n.defendAt = 3;
    const d = charMake('d', { allTraits: { BalancedGrip: 1 } });
    d.items.equipment[ItemSlot.LeftHand] = itemMake('oh', {
      itemClass: 'Dagger',
    });
    expect(attack(attackerMake(), d).blockedBy).toBe('offhand');
    n.uni = [];
    const e = charMake('e');
    e.items.equipment[ItemSlot.LeftHand] = itemMake('oh', {
      itemClass: 'Dagger',
    });
    expect(attack(attackerMake(), e).hit).toBe(true);
  });

  it('reads the defense settings', () => {
    Object.assign(n.settings, {
      'combat.attackerAttackBonus': 20,
      'combat.defenderBlockBonus': 3,
      'combat.defenseDexDivisor': 2,
      'combat.dodgeBonusDivisor': 5,
      'combat.skillDivisor': 1,
      'combat.damageStatDivisor': 1,
      'combat.defenseOffhandSkillDivisor': 1,
    });
    damagePhysicalSettingsLoad();
    const d = charMake('d', {
      totalStats: { [Stat.DEX]: 8 },
      skillLevels: { dagger: 1 },
    });
    d.items.equipment[ItemSlot.LeftHand] = itemMake('oh', {
      itemClass: 'Dagger',
      type: 'dagger',
      offhand: true,
    });
    attack(attackerMake(), d);
    expect(n.uni[0]).toEqual([21, 1]);
    expect(n.uni[1]).toEqual([3, 4]);
    expect(n.rand[2]).toEqual([13, 22]);
    expect(n.uni[4]).toEqual([21, 3]);
    expect(n.uni[7]).toEqual([3, 6]);
  });
});

describe('damagePhysicalAttack after the hit', () => {
  it('pushes with prone chance unless fleet of foot', () => {
    const a = attackerMake();
    (a.items.equipment[ItemSlot.RightHand] as Item).proneChance = 40;
    n.rolls = [false, false, false, true];
    attack(a, charMake('d'));
    expect(n.rolled[3]).toBe(40);
    expect(n.log).toContainEqual({
      cast: ['Push', undefined, 'd', { potency: 999, chance: 40 }],
    });
    n.log = [];
    n.rolled = [];
    attack(a, charMake('d', { effects: { FleetOfFoot: {} } }));
    expect(n.rolled).toHaveLength(3);
  });

  it('only uses stunning fist bare handed', () => {
    const d = charMake('d', {
      totalStats: { [Stat.CON]: 4 },
      allTraits: { CombatFortitude: 2 },
    });
    attack(attackerMake({ allTraits: { StunningFist: 2 } }), d);
    expect(n.oneInX).toEqual([372]);
  });

  it('stuns less often with combat fortitude and more often with stunning fist', () => {
    const target = (level: number) =>
      charMake('d', {
        totalStats: { [Stat.CON]: 4 },
        allTraits: { CombatFortitude: level },
      });
    const fist = attackerMake({ allTraits: { StunningFist: 2 } });
    fist.items.equipment[ItemSlot.RightHand] = undefined;

    attack(attackerMake(), target(0));
    attack(attackerMake(), target(1));
    attack(fist, target(0));

    expect(n.oneInX).toEqual([92, 216, 84]);
  });

  it('skips stuns on stunned targets', () => {
    for (const eff of ['Stun', 'RecentlyStunned']) {
      n.oneInX = [];
      attack(attackerMake(), charMake('d', { effects: { [eff]: {} } }));
      expect(n.oneInX).toEqual([]);
    }
  });

  it('rolls combat stuns from strength against constitution', () => {
    n.oneInXResult = true;
    const d = charMake('d', {
      totalStats: { [Stat.CON]: 4 },
      allTraits: { CombatFortitude: 2 },
    });
    attack(attackerMake({ totalStats: { [Stat.STR]: 2 } }), d);
    expect(n.oneInX).toEqual([372]);
    expect(msgs('d')).toContain("You've been knocked flat!");
    expect(n.log).toContainEqual({
      effect: [
        'd',
        'a',
        'Stun',
        {
          effect: {
            duration: 3,
            extra: { disableMessages: true },
          },
        },
      ],
    });
    n.oneInX = [];
    const fist = attackerMake({
      totalStats: { [Stat.STR]: 30 },
      allTraits: { StunningFist: 2 },
    });
    fist.items.equipment[ItemSlot.RightHand] = undefined;
    attack(fist, d);
    expect(n.oneInX).toEqual([12]);
    n.oneInX = [];
    n.settings['combat.cstunConMultiplier'] = 10;
    damagePhysicalSettingsLoad();
    attack(attackerMake(), d);
    expect(n.oneInX).toEqual([240]);
  });

  it('swaps with shadows when hidden is possible', () => {
    const a = attackerMake({ canHide: true, rollTraits: { ShadowSwap: true } });
    attack(a, charMake('d'));
    expect(msgs('a')).toContain('You swap places with your shadow!');
    expect(n.log).toContainEqual({
      effect: ['a', '', 'Hidden', { effect: { duration: -1 } }],
    });
    n.log = [];
    attack(attackerMake({ rollTraits: { ShadowSwap: true } }), charMake('d'));
    attack(attackerMake({ canHide: true }), charMake('d'));
    expect(n.log.some((x: any) => x.effect)).toBe(false);
  });

  it('gives encore mana while singing', () => {
    attack(
      attackerMake({
        effects: { Singing: {} },
        allTraits: { OffensiveEncore: 3 },
      }),
      charMake('d'),
    );
    expect(has('mana:a:3')).toBe(true);
  });

  it('applies ammo, encrust and weapon strike effects', () => {
    const a = attackerMake();
    Object.assign(a.items.equipment[ItemSlot.RightHand] as Item, {
      canShoot: true,
      encrustItem: 'gem',
      strikeEffect: { name: 'EffectBurn', potency: 2, duration: 5, chance: 60 },
    });
    a.items.equipment[ItemSlot.Ammo] = itemMake('arrow', {
      shots: 1,
      damageClass: DamageClass.Poison,
      strikeEffect: { name: 'SpellAmmo', potency: 4 },
    });
    n.rolls = [false, false, false, true];
    attack(a, charMake('d'));
    expect(dealt().damageClass).toBe(DamageClass.Poison);
    expect(has('slot:a:ammo:undefined')).toBe(true);
    const casts = n.log.filter((x: any) => x.cast || x.effect);
    expect(casts).toEqual([
      { cast: ['SpellAmmo', 'a', 'd', { potency: 4, chance: 100 }] },
      { cast: ['SpellEncrust', 'a', 'd', { potency: 3, chance: 100 }] },
      {
        effect: [
          'd',
          'a',
          'EffectBurn',
          { effect: { duration: 5, extra: { potency: 2 } } },
        ],
      },
    ]);
    expect(n.rolled[3]).toBe(60);
  });

  it('adds no strike effect to a defender the hit killed', () => {
    const a = attackerMake();
    (a.items.equipment[ItemSlot.RightHand] as Item).strikeEffect = {
      name: 'EffectBurn',
      chance: 100,
    };
    const d = charMake('d');
    n.rolls = [false, false, false, true];
    n.onDeal = () => {
      d.hp.current = 0;
    };
    attack(a, d);
    expect(n.log.some((x: any) => x.deal)).toBe(true);
    expect(n.log.some((x: any) => x.cast || x.effect)).toBe(false);
  });

  it('skips effects that fail their roll and ammo without a bow', () => {
    const a = attackerMake();
    (a.items.equipment[ItemSlot.RightHand] as Item).strikeEffect = {
      name: 'EffectBurn',
    };
    a.items.equipment[ItemSlot.Ammo] = itemMake('arrow', {
      shots: 3,
      strikeEffect: { name: 'SpellAmmo' },
    });
    attack(a, charMake('d'));
    expect(n.rolled[3]).toBe(100);
    expect(n.log.some((x: any) => x.cast || x.effect)).toBe(false);
    expect((a.items.equipment[ItemSlot.Ammo] as Item).shots).toBe(3);
  });

  it('keeps ammo with endless quiver', () => {
    const a = attackerMake({ rollTraits: { EndlessQuiver: true } });
    (a.items.equipment[ItemSlot.RightHand] as Item).canShoot = true;
    const arrow = itemMake('arrow', {});
    a.items.equipment[ItemSlot.Ammo] = arrow;
    attack(a, charMake('d'));
    expect(arrow.shots).toBeUndefined();
    (a as any).rollTraits = {};
    attack(a, charMake('d'));
    expect(arrow.shots).toBe(-1);
    expect(has('slot:a:ammo:undefined')).toBe(true);
  });

  it('wears tools on natural resources', () => {
    const wear = (name: string, type: string, extra = {}) => {
      n.log = [];
      const a = attackerMake();
      a.items.equipment[ItemSlot.RightHand] = itemMake('t', {
        itemClass: 'Mace',
        type,
        tier: 1,
        ...extra,
      });
      attack(
        a,
        charMake('d', { name, allegiance: Allegiance.NaturalResource }),
      );
      return n.log.filter((x) => `${x}`.startsWith('cond:t:')).slice(1);
    };
    expect(wear('iron vein', 'mace')).toEqual(['cond:t:50:a']);
    expect(wear('iron vein', 'staff')).toEqual(['cond:t:100:a']);
    expect(wear('oak tree', 'mace')).toEqual(['cond:t:100:a']);
    expect(wear('oak tree', 'staff')).toEqual(['cond:t:100:a']);
    expect(wear('oak tree', 'dagger')).toEqual(['cond:t:50:a']);
    expect(
      wear('oak tree', 'mace', { itemClass: 'Bottle', condition: 300 }),
    ).toEqual(['cond:t:300:a']);
    expect(msgs('a')).toContain('Your bottle is in critical condition!');
    expect(wear('oak tree', 'mace', { itemClass: 'Bottle' })).toEqual([
      'cond:t:20000:a',
    ]);
    n.settings['combat.resourceConditionDamage'] = 7;
    damagePhysicalSettingsLoad();
    expect(wear('oak tree', 'dagger')).toEqual(['cond:t:7:a']);
  });
});

describe('damagePhysicalAttack throws', () => {
  const thrower = (extra: Record<string, unknown> = {}, traits = {}) => {
    const a = attackerMake({ allTraits: traits });
    a.items.equipment[ItemSlot.RightHand] = itemMake('thrown', {
      itemClass: 'Mace',
      type: 'mace',
      tier: 1,
      ...extra,
    });
    return a;
  };
  const throwArgs = { isThrow: true, throwHand: ItemSlot.RightHand };

  it('throws with throwing skill and dex', () => {
    const a = thrower();
    a.skillLevels = { throwing: 1 };
    a.totalStats = { [Stat.STR]: 0, [Stat.DEX]: 1 };
    attack(a, charMake('d'), throwArgs);
    expect(dealt().isRanged).toBe(true);
    expect(n.uni[0]).toEqual([12, 3]);
  });

  it('drops thrown items at the target', () => {
    const a = thrower();
    attack(a, charMake('d'), throwArgs);
    expect(n.log.slice(-4)).toEqual([
      'slot:a:rightHand:undefined',
      'ground:6:6:thrown',
      'gain:a:1',
      'face:a:d',
    ]);
  });

  it('resolves throws on misses too', () => {
    n.defendAt = 0;
    attack(
      thrower(),
      charMake('d', { totalStats: { [Stat.Defense]: 20 } }),
      throwArgs,
    );
    expect(has('ground:6:6:thrown')).toBe(true);
  });

  it('keeps returning items and breaks bottles and traps', () => {
    attack(thrower({ returnsOnThrow: true }), charMake('d'), throwArgs);
    attack(thrower({}, { BoomerangArm: 1 }), charMake('d'), throwArgs);
    attack(thrower(), charMake('d'), { isThrow: true });
    expect(n.log.some((x) => `${x}`.startsWith('slot:'))).toBe(false);
    for (const [itemClass, message] of [
      ['Bottle', 'You hear the sound of glass shattering!'],
      ['Trap', 'You hear a mechanical snap and see parts fly all over!'],
    ]) {
      n.log = [];
      attack(thrower({ itemClass }), charMake('d'), throwArgs);
      expect(n.log).toContainEqual({ radius: ['a', 5, message] });
      expect(has('slot:a:rightHand:undefined')).toBe(true);
    }
  });

  it('spends shots and drops the stack when empty', () => {
    const a = thrower({ shots: 2 });
    attack(a, charMake('d'), throwArgs);
    expect((a.items.equipment[ItemSlot.RightHand] as Item).shots).toBe(1);
    expect(n.log.some((x) => `${x}`.startsWith('slot:'))).toBe(false);
    attack(a, charMake('d'), throwArgs);
    expect(has('slot:a:rightHand:undefined')).toBe(true);
  });

  it('throws from the left hand', () => {
    const a = thrower();
    a.items.equipment[ItemSlot.LeftHand] = itemMake('lt', {
      itemClass: 'Dagger',
      type: 'dagger',
      tier: 1,
    });
    attack(a, charMake('d'), { isThrow: true, throwHand: ItemSlot.LeftHand });
    expect(dealt().attackerWeapon.uuid).toBe('lt');
    expect(has('ground:6:6:lt')).toBe(true);
  });
});
