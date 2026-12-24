import type {
  ArmorClass,
  DamageArgs,
  ICharacter,
  IItemEffect,
  IItemEncrust,
  IPlayer,
  IServerGame,
  ISimpleItem,
  PhysicalAttackArgs,
  PhysicalAttackReturn,
  WeaponClass,
} from '@lotr/interfaces';
import {
  Allegiance,
  CombatEffect,
  DamageClass,
  HandsClasses,
  ItemClass,
  ItemSlot,
  MessageType,
  Skill,
  SoundEffect,
  Stat,
} from '@lotr/interfaces';
import {
  darknessIsDarkAt,
  visibilityCanHide,
  visibilityCanSeeThroughStealthOf,
} from '@lotr/visibility';
import { clamp, isNumber, random } from 'lodash';

import {
  canGainSkillFromTarget,
  engageInCombat,
  getSkillLevel,
  getStat,
  isDead,
  isPlayer,
  isUtilizingMartialWeapon,
  mana,
  manaDamage,
  oneToLUK,
  rollTraitValue,
} from '@lotr/characters';
import {
  coreStatDamageMultipliers,
  coreWeaponTiers,
  coreWeaponTiersNPC,
  effectExists,
  getHandsItem,
  isShield,
  isWeapon,
  itemCanGetBenefitsFrom,
  itemCreate,
  itemIsBroken,
  itemIsOwnedAndUnbroken,
  itemPropertiesGet,
  itemPropertyGet,
  itemPropertySet,
  settingClassConfigGet,
  settingGameGet,
  traitHasLearned,
  traitLevel,
  traitLevelValue,
} from '@lotr/content';
import { getEffect, hasEffect } from '@lotr/effects';
import { effectAdd, effectRemove } from '@lotr/effects-engine';
import { equipmentSlotSet } from '@lotr/equipment';
import { calcSkillLevelForCharacter } from '@lotr/exp';
import { messageSendLogToPlayer, messageSendLogToRadius } from '@lotr/messages';
import { oneInX, rollInOneHundred, uniformRoll } from '@lotr/rng';
import { distanceFrom } from '@lotr/shared';
import { worldItemDropLocationGet } from '@lotr/world';
import { agroAdd } from './agro';
import {
  combatDamageDeal,
  combatDamageModify,
  combatEffectSend,
} from './combat';
import { itemConditionACModifierGet, itemConditionLose } from './itemcondition';
import { movementFaceTowards } from './movement';
import { playerSkillFlag, playerSkillGainCurrent } from './playerskill';
import { spellCast } from './spellcast';

interface WeaponAttackStats {
  damage: number[];
  variance: { min: number; max: number };
  scaling: number[];
  bonus: number[];
  weakPercent: number;
  strongPercent: number;
}

interface AttackerScope {
  skill: number;
  skill4: number;
  offense: number;
  accuracy: number;
  dex: number;
  damageStat: number;
  damageStat4: number;
  level: number;
  damage: number;
  isWeak: boolean;
  isStrong: boolean;
  weapon: ISimpleItem;
  attackerDamageStat: Stat.STR | Stat.DEX;
}

interface DefenderScope {
  skill: number;
  defense: number;
  agi: number;
  dex: number;
  dex4: number;
  armorClass: number;
  weaponAC: number;
  shieldAC: number;
  shieldDefense: number;
  offhandAC: number;
  offhandDefense: number;
  offhandSkill: number;
  level: number;
  mitigation: number;
  dodgeBonus: number;
  armor: ISimpleItem;
  blocker: ISimpleItem;
  shield?: ISimpleItem | undefined;
  offhand?: ISimpleItem | undefined;
}

let damagePhysicalStrongAttackBaseChance = 50;
let damagePhysicalWeakAttackLuckReduction = 10;
let damagePhysicalAttackVarianceBaseBonusRolls = 1;
let damagePhysicalAttackVarianceStrongBonusRolls = 2;
let damagePhysicalSkillDivisor = 4;
let damagePhysicalDamageStatDivisor = 4;
let damagePhysicalDefenseDexDivisor = 4;
let damagePhysicalDefenseOffhandSkillDivisor = 4;
let damagePhysicalDodgeBonusDivisor = 10;
let damagePhysicalDefenderBlockBonus = 1;
let damagePhysicalAttackerAttackBonus = 10;
let damagePhysicalLevelDifferenceRange = 10;
let damagePhysicalLevelDifferenceMultiplier = 5;
let damagePhysicalMitigationMax = 75;
let damagePhysicalOffhandDamageReduction = 0.8;
let damagePhysicalCstunConMultiplier = 21;
let damagePhysicalResourceConditionDamage = 50;

export function damagePhysicalSettingsLoad(): void {
  damagePhysicalStrongAttackBaseChance =
    settingGameGet('combat', 'strongAttackBaseChance') ?? 50;
  damagePhysicalWeakAttackLuckReduction =
    settingGameGet('combat', 'weakAttackLuckReduction') ?? 10;
  damagePhysicalAttackVarianceBaseBonusRolls =
    settingGameGet('combat', 'attackVarianceBaseBonusRolls') ?? 1;
  damagePhysicalAttackVarianceStrongBonusRolls =
    settingGameGet('combat', 'attackVarianceStrongBonusRolls') ?? 2;
  damagePhysicalSkillDivisor = settingGameGet('combat', 'skillDivisor') ?? 4;
  damagePhysicalDamageStatDivisor =
    settingGameGet('combat', 'damageStatDivisor') ?? 4;
  damagePhysicalDefenseDexDivisor =
    settingGameGet('combat', 'defenseDexDivisor') ?? 4;
  damagePhysicalDefenseOffhandSkillDivisor =
    settingGameGet('combat', 'defenseOffhandSkillDivisor') ?? 4;
  damagePhysicalDodgeBonusDivisor =
    settingGameGet('combat', 'dodgeBonusDivisor') ?? 10;
  damagePhysicalDefenderBlockBonus =
    settingGameGet('combat', 'defenderBlockBonus') ?? 1;
  damagePhysicalAttackerAttackBonus =
    settingGameGet('combat', 'attackerAttackBonus') ?? 10;
  damagePhysicalLevelDifferenceRange =
    settingGameGet('combat', 'levelDifferenceRange') ?? 10;
  damagePhysicalLevelDifferenceMultiplier =
    settingGameGet('combat', 'levelDifferenceMultiplier') ?? 5;
  damagePhysicalMitigationMax = settingGameGet('combat', 'mitigationMax') ?? 75;

  damagePhysicalOffhandDamageReduction =
    settingGameGet('character', 'offhandDamageReduction') ?? 0.8;
  damagePhysicalCstunConMultiplier =
    settingGameGet('combat', 'cstunConMultiplier') ?? 21;
  damagePhysicalResourceConditionDamage =
    settingGameGet('combat', 'resourceConditionDamage') ?? 50;
}

function damagePhysicalTierDataGet(attacker: ICharacter) {
  const playerTiers = coreWeaponTiers();
  const npcTiers = coreWeaponTiersNPC();

  // player
  if (isPlayer(attacker)) return playerTiers;

  // player summon
  if (attacker.allegianceReputation?.[Allegiance.Enemy] < -10000) {
    return playerTiers;
  }

  // npc or npc summon
  return npcTiers;
}

// get the base damage information for a weapon
function damagePhysicalWeaponInfoDetermine(
  attacker: ICharacter,
  weapon: ISimpleItem,
  weaponSkill: number,
  bonusRolls = 0,
): {
  damage: number;
  isWeak: boolean;
  isStrong: boolean;
} {
  const { itemClass, tier, attackRange, twoHanded } = itemPropertiesGet(
    weapon,
    ['itemClass', 'tier', 'attackRange', 'twoHanded'],
  );

  let totalAttackRange = attackRange ?? 0;
  if (twoHanded) {
    totalAttackRange = Math.max(
      totalAttackRange,
      traitLevelValue(attacker, 'ExtendedReach'),
    );
  }

  let totalTier = tier ?? 1;
  if (
    itemClass === ItemClass.Hands ||
    itemClass === ItemClass.Gloves ||
    itemClass === ItemClass.Claws
  ) {
    totalTier += traitLevelValue(attacker, 'BrassKnuckles');
  }

  const hasOffhand = attacker.items.equipment[ItemSlot.LeftHand];
  if (!hasOffhand && !twoHanded && traitLevelValue(attacker, 'FirmGrip')) {
    totalTier += 1;
  }

  const allStatMultipliers = coreStatDamageMultipliers();
  const weaponTiers = damagePhysicalTierDataGet(attacker);

  const scaleStat = (totalAttackRange ?? 0) > 2 ? Stat.DEX : Stat.STR;
  const statMultipliers: number[] = allStatMultipliers[scaleStat];
  let weaponStats: WeaponAttackStats =
    weaponTiers[(itemClass ?? ItemClass.Mace) as WeaponClass];

  if (
    traitLevel(attacker, 'ThiefGrip') &&
    [ItemClass.Shortsword, ItemClass.Dagger].includes(itemClass as WeaponClass)
  ) {
    weaponStats = weaponTiers[ItemClass.Longsword];
  }

  if (
    traitLevel(attacker, 'SmashingBoard') &&
    [ItemClass.Shield].includes(itemClass as WeaponClass)
  ) {
    weaponStats = weaponTiers[ItemClass.Mace];
  }

  if (!weaponStats) {
    return { damage: 0, isWeak: false, isStrong: false };
  }

  let attackerScaleStatValue = getStat(attacker, scaleStat);
  attackerScaleStatValue += Math.floor(
    getStat(attacker, Stat.INT) * traitLevelValue(attacker, 'StrongMind'),
  );

  const scaleStatValue =
    statMultipliers[
      Math.min(statMultipliers.length - 1, attackerScaleStatValue)
    ];

  const { damage, variance, scaling, bonus, weakPercent, strongPercent } =
    weaponStats;

  // pre-calculate strong/weak hits
  const swashValue = Math.max(0, 1 - traitLevelValue(attacker, 'Swashbuckler'));
  const didFlub = rollInOneHundred(weakPercent * swashValue);
  const didCrit = rollInOneHundred(strongPercent);

  let canBeWeak = false;
  let canBeStrong = false;

  // 50/50 chance to use weak dice at 10 luk. more luk = more chance of crit
  const strongChance =
    damagePhysicalStrongAttackBaseChance +
    (oneToLUK(attacker) - damagePhysicalWeakAttackLuckReduction);

  if (rollInOneHundred(strongChance)) {
    canBeStrong = true;
  } else {
    canBeWeak = true;
  }

  // check if weak or strong hit
  const isWeak = canBeWeak && didFlub;
  const isStrong = canBeStrong && didCrit;

  const baseDamage = damage[totalTier ?? 0] ?? 1;

  // damage is baseDamage * scale value * stat scale value * (variance [rolled `bonusRolls` + 1 times])
  let totalDamage = baseDamage;
  totalDamage *= scaling[Math.min(scaling.length - 1, weaponSkill)]!;
  totalDamage *= scaleStatValue!;

  // apply one variance hit + 1 per bonus roll
  let bonusDamage = 0;
  let totalBonusRolls = damagePhysicalAttackVarianceBaseBonusRolls + bonusRolls;

  // weak hits remove all variance, always hit the min possible
  if (isWeak) totalBonusRolls = 0;

  // strong hits add 2 bonus variance rolls
  if (isStrong) totalBonusRolls += damagePhysicalAttackVarianceStrongBonusRolls;

  for (let i = 0; i < totalBonusRolls; i++) {
    const varianceMultiplier = random(variance.min, variance.max) / 100;
    bonusDamage += totalDamage * varianceMultiplier;
  }

  totalDamage += bonusDamage;

  // add bonus damage based on skill to give weapons a little extra oomph early on
  totalDamage += random(0, bonus[Math.min(bonus.length - 1, weaponSkill)]!);

  totalDamage = Math.floor(totalDamage);

  return { damage: totalDamage, isWeak, isStrong };
}

// resolve throwing and possibly breaking an item
function damagePhysicalThrowResolve(
  attacker: ICharacter,
  defender: ICharacter,
  hand: ItemSlot,
  item: ISimpleItem,
) {
  const { shots, itemClass, returnsOnThrow } = itemPropertiesGet(item, [
    'shots',
    'itemClass',
    'returnsOnThrow',
  ]);

  if (returnsOnThrow || traitLevel(attacker, 'BoomerangArm')) {
    return;
  }

  const breakTypes = {
    Bottle: 'You hear the sound of glass shattering!',
    Trap: 'You hear a mechanical snap and see parts fly all over!',
  };

  if (breakTypes[itemClass as keyof typeof breakTypes]) {
    equipmentSlotSet(attacker, hand, undefined);
    messageSendLogToRadius(
      attacker,
      5,
      { message: breakTypes[itemClass as keyof typeof breakTypes] },
      [MessageType.Combat],
    );
  } else if (shots) {
    itemPropertySet(item, 'shots', shots - 1);

    if (shots - 1 <= 0) {
      equipmentSlotSet(attacker, hand, undefined);
    }
  } else {
    equipmentSlotSet(attacker, hand, undefined);

    const {
      state,
      x: dropX,
      y: dropY,
    } = worldItemDropLocationGet(attacker, defender.x, defender.y);
    state.addItemToGround(dropX, dropY, item);
  }
}

// check if the person you're attacking is the target (used for CFX)
function damagePhysicalTargetDetermine(
  attacker: ICharacter,
  defender: ICharacter,
  args: PhysicalAttackArgs,
): string | undefined {
  if (!defender) return '';
  if (isNumber(args.attackNum)) return undefined;
  if (defender.agro[attacker.uuid]) return defender.uuid;
  return '';
}

// get the attacker weapon
function damagePhysicalAttackerWeaponGet(
  attacker: ICharacter,
  args: PhysicalAttackArgs,
): ISimpleItem {
  const { isThrow, throwHand, isOffhand, isKick, isPunch } = args;

  let attackerWeapon: ISimpleItem | undefined;

  // check throws and grab the thrown hand first
  if (isThrow && throwHand) {
    attackerWeapon = attacker.items.equipment[throwHand];

    // otherwise we grab the offhand
  } else if (isOffhand) {
    attackerWeapon = attacker.items.equipment[ItemSlot.LeftHand];

    // otherwise, boots maybe?
  } else if (isKick) {
    attackerWeapon = attacker.items.equipment[ItemSlot.Feet] || {
      name: 'feet',
      uuid: 'feet',
      mods: {
        itemClass: ItemClass.Boots,
        type: Skill.Martial,
        tier: 1,
        condition: 20000,
      },
    };

    // but the general case, we grab the right hand and/or hands item
  } else {
    attackerWeapon = attacker.items.equipment[ItemSlot.RightHand];

    if (isPunch || !attackerWeapon) {
      attackerWeapon =
        attacker.items.equipment[ItemSlot.Hands] || getHandsItem();
    }
  }

  return attackerWeapon as ISimpleItem;
}

function damagePhysicalDefenderArmorGet(defender: ICharacter): {
  armor: ISimpleItem;
  blocker: ISimpleItem;
  shield: ISimpleItem | undefined;
  offhand: ISimpleItem | undefined;
} {
  let defenderArmor: ISimpleItem | undefined;

  // check all of the valid armor slots
  if (
    !defenderArmor &&
    defender.items.equipment[ItemSlot.Robe2] &&
    !itemIsBroken(defender.items.equipment[ItemSlot.Robe2]!)
  ) {
    defenderArmor = defender.items.equipment[ItemSlot.Robe2];
  }

  if (
    !defenderArmor &&
    defender.items.equipment[ItemSlot.Robe1] &&
    !itemIsBroken(defender.items.equipment[ItemSlot.Robe1]!)
  ) {
    defenderArmor = defender.items.equipment[ItemSlot.Robe1];
  }

  if (
    !defenderArmor &&
    defender.items.equipment[ItemSlot.Armor] &&
    !itemIsBroken(defender.items.equipment[ItemSlot.Armor]!)
  ) {
    defenderArmor = defender.items.equipment[ItemSlot.Armor];
  }

  // no armor? get a default one
  if (!defenderArmor) {
    defenderArmor = {
      name: 'body',
      uuid: 'body',
      mods: { itemClass: ItemClass.Fur, condition: 20000 },
    };
  }

  const rightHand = defender.items.equipment[ItemSlot.RightHand];

  const defenderBlocker =
    rightHand && itemCanGetBenefitsFrom(defender, rightHand)
      ? rightHand
      : getHandsItem();

  const leftHand = defender.items.equipment[ItemSlot.LeftHand];
  const defenderShield =
    leftHand && isShield(leftHand) && itemCanGetBenefitsFrom(defender, leftHand)
      ? leftHand
      : undefined;
  const defenderOffhand =
    leftHand &&
    (itemPropertyGet(leftHand, 'offhand') ||
      traitLevel(defender, 'BalancedGrip')) &&
    itemCanGetBenefitsFrom(defender, leftHand)
      ? leftHand
      : undefined;

  return {
    armor: defenderArmor,
    blocker: defenderBlocker,
    shield: defenderShield,
    offhand: defenderOffhand,
  };
}

function damagePhysicalAttackerScopeGet(
  attacker: ICharacter,
  weapon: ISimpleItem,
  args: PhysicalAttackArgs,
  levelDifference: number,
): AttackerScope {
  const { isThrow } = args;
  let { offhandMultiplier, accuracyLoss } = args;
  offhandMultiplier = offhandMultiplier ?? 1;
  accuracyLoss = accuracyLoss ?? 1;

  const { type, secondaryType, canShoot } = itemPropertiesGet(weapon, [
    'type',
    'secondaryType',
    'canShoot',
  ]);

  // get relevant skill info for attacker
  let attackerSkill =
    calcSkillLevelForCharacter(
      attacker,
      isThrow ? Skill.Throwing : (type as Skill),
    ) + 1;
  if (secondaryType) {
    attackerSkill = Math.floor(
      (attackerSkill +
        calcSkillLevelForCharacter(attacker, secondaryType as Skill)) /
        2,
    );
  }

  // get relevant stat info for attacker
  const attackerDamageStat =
    isThrow || type === Skill.Ranged ? Stat.DEX : Stat.STR;
  const baseDamageStat = getStat(attacker, attackerDamageStat);

  // get a base number of bonus attack rolls
  let bonusAttackRolls = getStat(attacker, Stat.WeaponDamageRolls);

  // if we have ammo, we grab the bonus from that
  const ammo = attacker.items.equipment[ItemSlot.Ammo];
  const ammoClass = itemPropertyGet(ammo, 'itemClass');

  if (canShoot && ammo && ammoClass !== ItemClass.Wand) {
    const { tier } = itemPropertiesGet(ammo, ['tier']);
    bonusAttackRolls += (tier ?? 0) + traitLevelValue(attacker, 'StrongShots');
  }

  // if we have a wand, we grab the tier of it for bonus rolls
  if (ammoClass === ItemClass.Wand) {
    const { tier } = itemPropertiesGet(ammo, ['tier']);
    bonusAttackRolls += tier ?? 0;
  }

  const { damage, isWeak, isStrong } = damagePhysicalWeaponInfoDetermine(
    attacker,
    weapon,
    attackerSkill,
    bonusAttackRolls,
  );

  let offense = Math.floor(getStat(attacker, Stat.Offense) * offhandMultiplier);

  let accuracy =
    Math.floor(getStat(attacker, Stat.DEX) * offhandMultiplier) - accuracyLoss;

  // if an NPC is higher level than their target, we give them some sizable buffing
  if (!isPlayer(attacker) && levelDifference > 0) {
    offense += Math.floor(levelDifference / 2);
    accuracy += Math.floor(levelDifference / 2);
  }

  return {
    skill: attackerSkill,
    skill4: Math.floor(attackerSkill / damagePhysicalSkillDivisor),
    offense,
    accuracy,
    dex:
      Math.floor(getStat(attacker, Stat.DEX) * offhandMultiplier) +
      traitLevelValue(attacker, 'MartialAcuity'),
    damageStat: Math.floor(baseDamageStat * offhandMultiplier),
    damageStat4: Math.floor(
      (baseDamageStat / damagePhysicalDamageStatDivisor) * offhandMultiplier,
    ),
    level: attacker.level,
    damage,
    isWeak,
    isStrong,
    weapon,
    attackerDamageStat,
  };
}

function damagePhysicalDefenderScopeGet(defender: ICharacter): DefenderScope {
  const {
    armor: defenderArmor,
    blocker: defenderBlocker,
    shield: defenderShield,
    offhand: defenderOffhand,
  } = damagePhysicalDefenderArmorGet(defender);

  let defenderACBoost = itemConditionACModifierGet(defenderArmor);
  if (defenderShield) {
    defenderACBoost += itemConditionACModifierGet(defenderShield);
  }

  const armorStats = itemPropertyGet(
    defender.items.equipment[ItemSlot.Armor],
    'stats',
  );
  const { type: blockerType, stats: blockerStats } = itemPropertiesGet(
    defenderBlocker,
    ['type', 'stats'],
  );
  const { stats: shieldStats } = itemPropertiesGet(defenderShield, ['stats']);
  const { type: offhandType, stats: offhandStats } = itemPropertiesGet(
    defenderOffhand,
    ['type', 'stats', 'itemClass'],
  );

  const offhandACBoost =
    defenderOffhand && isWeapon(defenderOffhand)
      ? traitLevelValue(defender, 'MainGauche')
      : 0;

  return {
    skill: getSkillLevel(defender, blockerType as Skill) + 1,
    defense: getStat(defender, Stat.Defense),
    agi: getStat(defender, Stat.AGI),
    dex: getStat(defender, Stat.DEX),
    dex4: Math.floor(
      getStat(defender, Stat.DEX) / damagePhysicalDefenseDexDivisor,
    ),
    armorClass: getStat(defender, Stat.ArmorClass) + defenderACBoost,
    weaponAC: blockerStats?.[Stat.WeaponArmorClass] ?? 0,
    shieldAC: shieldStats?.[Stat.ArmorClass] ?? 0,
    shieldDefense: shieldStats?.[Stat.Defense] ?? 0,
    offhandAC: offhandACBoost + (offhandStats?.[Stat.WeaponArmorClass] ?? 0),
    offhandDefense: offhandStats?.[Stat.Defense] ?? 0,
    offhandSkill: defenderOffhand
      ? Math.floor(getSkillLevel(defender, offhandType as Skill) + 1) /
        damagePhysicalDefenseOffhandSkillDivisor
      : 0,
    level: defender.level,
    mitigation: getStat(defender, Stat.Mitigation),
    dodgeBonus: Math.floor(
      (100 - (armorStats?.[Stat.Mitigation] ?? 0)) /
        damagePhysicalDodgeBonusDivisor,
    ),
    armor: defenderArmor,
    blocker: defenderBlocker,
    shield: defenderShield,
    offhand: defenderOffhand,
  };
}

// only ever widens the dodge side of the roll
function damagePhysicalMartialAgilityBoost(
  defender: ICharacter,
  defenderRoll: number,
): number {
  const boost = traitLevelValue(defender, 'MartialAgility');
  if (boost <= 0 || defenderRoll <= 0) return 0;

  const isUnarmed = !defender.items.equipment[ItemSlot.RightHand];
  const canUseMartialWeapon =
    traitHasLearned(defender, 'MartialWeapons') &&
    isUtilizingMartialWeapon(defender);
  if (!isUnarmed && !canUseMartialWeapon) return 0;

  return Math.floor(defenderRoll * boost);
}

// try to dodge, return true if it worked
function damagePhysicalDodgeTry(
  attacker: ICharacter,
  defender: ICharacter,
  attackerScope: AttackerScope,
  defenderScope: DefenderScope,
  args: PhysicalAttackArgs,
): boolean {
  const { attackRange, isBackstab, isMug, attackerName } = args;
  const weapon = attackerScope.weapon;

  const attackerBlockLeftSide = Math.floor(
    damagePhysicalAttackerAttackBonus +
      attackerScope.skill +
      attackerScope.offense,
  );
  const attackerBlockRightSide = Math.floor(
    attackerScope.dex + attackerScope.skill,
  );

  const defenderDodgeLeftSide = Math.floor(
    damagePhysicalDefenderBlockBonus + defenderScope.defense,
  );
  const defenderDodgeRightSide = Math.floor(
    defenderScope.dex4 + defenderScope.agi,
  );

  const attackerDodgeRoll =
    uniformRoll(attackerBlockLeftSide, attackerBlockRightSide) +
    attackerScope.accuracy;

  const defenderRoll = uniformRoll(
    defenderDodgeLeftSide,
    defenderDodgeRightSide,
  );

  const defenderDodgeRoll =
    defenderScope.dodgeBonus -
    defenderRoll -
    damagePhysicalMartialAgilityBoost(defender, defenderRoll);

  let attackDistance = attackRange ? attackRange : 0;
  const distBetween = distanceFrom(attacker, defender);

  if (isBackstab || isMug) {
    attackDistance = 0;
  }

  const dodgeRoll = random(defenderDodgeRoll, attackerDodgeRoll);

  let forceMiss = false;
  const mirrorImageEffect = getEffect(defender, 'MirrorImage');
  if (mirrorImageEffect) {
    forceMiss = true;

    mirrorImageEffect.effectInfo.charges ??= 0;
    mirrorImageEffect.effectInfo.charges--;
    if (mirrorImageEffect.effectInfo.charges <= 0) {
      effectRemove(defender, mirrorImageEffect);
    }
  }

  if (forceMiss || dodgeRoll < 0 || attackDistance < distBetween) {
    const itemClass = itemPropertyGet(weapon, 'itemClass') ?? ItemClass.Rock;

    combatEffectSend(attacker, defender.uuid, CombatEffect.BlockMiss);

    messageSendLogToPlayer(
      attacker,
      {
        message: 'You miss!',
        sfx: (args?.attackNum ?? 0) > 0 ? undefined : SoundEffect.CombatMiss,
        setTarget: damagePhysicalTargetDetermine(attacker, defender, args),
        logInfo: {
          type: 'miss',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: defender.name,
        },
      },
      [MessageType.Combat, MessageType.Self, MessageType.Miss],
    );

    messageSendLogToPlayer(
      defender,
      {
        message: `${attackerName} misses!`,
        logInfo: {
          type: 'miss',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: attacker.name,
        },
      },
      [MessageType.Combat, MessageType.Other, MessageType.Miss],
    );

    return true;
  }

  return false;
}

// try to block with armor, return true if it worked
function damagePhysicalArmorBlockTry(
  attacker: ICharacter,
  defender: ICharacter,
  attackerScope: AttackerScope,
  defenderScope: DefenderScope,
  args: PhysicalAttackArgs,
): boolean {
  const { attackerName } = args;
  const weapon = attackerScope.weapon;

  const defenderBlockLeftSide = Math.floor(
    damagePhysicalDefenderBlockBonus + defenderScope.defense,
  );
  const defenderBlockRightSide = Math.floor(defenderScope.armorClass);

  const attackerBlockLeftSide = Math.floor(
    damagePhysicalAttackerAttackBonus +
      attackerScope.skill +
      attackerScope.offense,
  );
  const attackerBlockRightSide = Math.floor(
    attackerScope.dex + attackerScope.skill,
  );

  const attackerACRoll = Math.max(
    1,
    uniformRoll(attackerBlockLeftSide, attackerBlockRightSide),
  );
  const defenderACRoll = -uniformRoll(
    defenderBlockLeftSide,
    defenderBlockRightSide,
  );

  const acRoll = random(defenderACRoll, attackerACRoll);

  if (acRoll < 0) {
    const itemClass = itemPropertyGet(weapon, 'itemClass') ?? ItemClass.Rock;

    combatEffectSend(attacker, defender.uuid, CombatEffect.BlockArmor);

    messageSendLogToPlayer(
      attacker,
      {
        message: 'You were blocked by armor!',
        sfx:
          (args?.attackNum ?? 0) > 0 ? undefined : SoundEffect.CombatBlockArmor,
        setTarget: damagePhysicalTargetDetermine(attacker, defender, args),
        logInfo: {
          type: 'block-armor',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: defender.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Self,
        MessageType.Block,
        MessageType.Armor,
      ],
    );

    messageSendLogToPlayer(
      defender,
      {
        message: `${attackerName} was blocked by your armor!`,
        logInfo: {
          type: 'block-armor',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: attacker.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Other,
        MessageType.Block,
        MessageType.Armor,
      ],
    );

    itemConditionLose(defenderScope.armor, 1, defender);
    return true;
  }

  return false;
}

// try to block with weapon, return true if it worked
function damagePhysicalWeaponBlockTry(
  attacker: ICharacter,
  defender: ICharacter,
  attackerScope: AttackerScope,
  defenderScope: DefenderScope,
  args: PhysicalAttackArgs,
): boolean {
  const { attackerName } = args;
  const weapon = attackerScope.weapon;

  const attackerBlockLeftSide = Math.floor(
    damagePhysicalAttackerAttackBonus +
      attackerScope.skill +
      attackerScope.offense,
  );
  const attackerWeaponBlockRightSide = Math.floor(
    attackerScope.damageStat4 + attackerScope.dex + attackerScope.skill,
  );

  const defenderWeaponBlockLeftSide =
    damagePhysicalDefenderBlockBonus + defenderScope.weaponAC;
  const defenderWeaponBlockRightSide = Math.floor(
    defenderScope.dex4 + defenderScope.skill,
  );

  const attackerWeaponBlockRoll = uniformRoll(
    attackerBlockLeftSide,
    attackerWeaponBlockRightSide,
  );
  const defenderWeaponBlockRoll = -uniformRoll(
    defenderWeaponBlockLeftSide,
    defenderWeaponBlockRightSide,
  );

  const acRoll = random(defenderWeaponBlockRoll, attackerWeaponBlockRoll);
  const canDefenderUseBlocker = itemIsOwnedAndUnbroken(
    defender,
    defenderScope.blocker,
  );

  if (acRoll < 0 && canDefenderUseBlocker) {
    const itemClass = itemPropertyGet(weapon, 'itemClass') ?? ItemClass.Rock;
    const defenderItemClass =
      itemPropertyGet(defenderScope.blocker, 'itemClass') ?? ItemClass.Rock;

    combatEffectSend(attacker, defender.uuid, CombatEffect.BlockWeapon);

    messageSendLogToPlayer(
      attacker,
      {
        message: `You were blocked by ${defender.name}'s ${defenderItemClass.toLowerCase()}!`,
        sfx:
          (args?.attackNum ?? 0) > 0
            ? undefined
            : SoundEffect.CombatBlockWeapon,
        setTarget: damagePhysicalTargetDetermine(attacker, defender, args),
        logInfo: {
          type: 'block-weapon',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: defender.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Self,
        MessageType.Block,
        MessageType.Weapon,
      ],
    );

    messageSendLogToPlayer(
      defender,
      {
        message: `${attackerName} was blocked by your ${defenderItemClass.toLowerCase()}!`,
        logInfo: {
          type: 'block-weapon',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: attacker.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Other,
        MessageType.Block,
        MessageType.Weapon,
      ],
    );

    itemConditionLose(defenderScope.blocker, 1, defender);
    return true;
  }

  return false;
}

// try to block with shield, return true if it worked
function damagePhysicalShieldBlockTry(
  attacker: ICharacter,
  defender: ICharacter,
  attackerScope: AttackerScope,
  defenderScope: DefenderScope,
  args: PhysicalAttackArgs,
): boolean {
  if (!defenderScope.shield) return false;

  const { attackerName } = args;
  const weapon = attackerScope.weapon;

  const defenderShieldBlockLeftSide = Math.floor(
    damagePhysicalDefenderBlockBonus +
      defenderScope.shieldDefense +
      defenderScope.shieldAC,
  );
  const defenderShieldBlockRightSide = Math.floor(
    defenderScope.dex4 + defenderScope.skill,
  );

  const attackerBlockLeftSide = Math.floor(
    damagePhysicalAttackerAttackBonus +
      attackerScope.skill +
      attackerScope.offense,
  );
  const attackerBlockRightSide = Math.floor(
    attackerScope.damageStat4 + attackerScope.dex + attackerScope.skill,
  );

  const attackerShieldBlockRoll = Math.max(
    1,
    uniformRoll(attackerBlockLeftSide, attackerBlockRightSide),
  );
  const defenderShieldBlockRoll = -uniformRoll(
    defenderShieldBlockLeftSide,
    defenderShieldBlockRightSide,
  );

  const acRoll = random(attackerShieldBlockRoll, defenderShieldBlockRoll);
  const canDefenderUseShield = itemIsOwnedAndUnbroken(
    defender,
    defenderScope.shield,
  );

  if (acRoll < 0 && canDefenderUseShield) {
    const itemClass = itemPropertyGet(weapon, 'itemClass') ?? ItemClass.Rock;

    combatEffectSend(attacker, defender.uuid, CombatEffect.BlockShield);

    messageSendLogToPlayer(
      attacker,
      {
        message: `You were blocked by ${defender.name}'s shield!`,
        sfx:
          (args?.attackNum ?? 0) > 0 ? undefined : SoundEffect.CombatBlockArmor,
        setTarget: damagePhysicalTargetDetermine(attacker, defender, args),
        logInfo: {
          type: 'block-shield',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: defender.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Self,
        MessageType.Block,
        MessageType.Shield,
      ],
    );

    messageSendLogToPlayer(
      defender,
      {
        message: `${attackerName} was blocked by your shield!`,
        logInfo: {
          type: 'block-shield',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: attacker.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Other,
        MessageType.Block,
        MessageType.Shield,
      ],
    );

    itemConditionLose(defenderScope.shield, 1, defender);
    return true;
  }

  return false;
}

// try to block with offhand weapon, return true if it worked
function damagePhysicalOffhandBlockTry(
  attacker: ICharacter,
  defender: ICharacter,
  attackerScope: AttackerScope,
  defenderScope: DefenderScope,
  args: PhysicalAttackArgs,
): boolean {
  if (!defenderScope.offhand) return false;

  const { attackerName } = args;
  const weapon = attackerScope.weapon;

  const attackerBlockLeftSide = Math.floor(
    damagePhysicalAttackerAttackBonus +
      attackerScope.skill +
      attackerScope.offense,
  );
  const attackerBlockRightSide = Math.floor(
    attackerScope.damageStat4 + attackerScope.dex + attackerScope.skill,
  );

  const defenderOffhandBlockLeftSide = Math.floor(
    damagePhysicalDefenderBlockBonus +
      defenderScope.offhandDefense +
      defenderScope.offhandAC,
  );
  const defenderOffhandBlockRightSide = Math.floor(
    defenderScope.dex4 + defenderScope.offhandSkill,
  );

  const attackerOffhandBlockRoll = Math.max(
    1,
    uniformRoll(attackerBlockLeftSide, attackerBlockRightSide),
  );
  const defenderOffhandBlockRoll = -uniformRoll(
    defenderOffhandBlockLeftSide,
    defenderOffhandBlockRightSide,
  );

  const acRoll = random(attackerOffhandBlockRoll, defenderOffhandBlockRoll);
  const canDefenderUseOffhand = itemIsOwnedAndUnbroken(
    defender,
    defenderScope.offhand,
  );

  if (acRoll < 0 && canDefenderUseOffhand) {
    const itemClass = itemPropertyGet(weapon, 'itemClass') ?? ItemClass.Rock;
    const defenderItemClass =
      itemPropertyGet(defenderScope.offhand, 'itemClass') ?? ItemClass.Rock;

    combatEffectSend(attacker, defender.uuid, CombatEffect.BlockOffhand);

    messageSendLogToPlayer(
      attacker,
      {
        message: `You were blocked by ${defender.name}'s ${defenderItemClass.toLowerCase()}!`,
        sfx:
          (args?.attackNum ?? 0) > 0
            ? undefined
            : SoundEffect.CombatBlockWeapon,
        setTarget: damagePhysicalTargetDetermine(attacker, defender, args),
        logInfo: {
          type: 'block-offhand',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: defender.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Self,
        MessageType.Block,
        MessageType.Offhand,
      ],
    );

    messageSendLogToPlayer(
      defender,
      {
        message: `${attackerName} was blocked by your ${defenderItemClass.toLowerCase()}!`,
        logInfo: {
          type: 'block-offhand',
          uuid: attacker.uuid,
          weapon: itemClass,
          damage: 0,
          monsterName: attacker.name,
        },
      },
      [
        MessageType.Combat,
        MessageType.Other,
        MessageType.Block,
        MessageType.Offhand,
      ],
    );

    itemConditionLose(defenderScope.offhand, 1, defender);
    return true;
  }

  return false;
}

// try to combat-stun from a melee hit
function damagePhysicalStunAttempt(
  game: IServerGame,

  attacker: ICharacter,
  defender: ICharacter,
  attackerWeapon: ISimpleItem,
): void {
  if (hasEffect(defender, 'Stun') || hasEffect(defender, 'RecentlyStunned')) {
    return;
  }

  const hasFleetOfFoot = hasEffect(defender, 'FleetOfFoot');
  const proneChance = itemPropertyGet(attackerWeapon, 'proneChance') ?? 0;

  // if we can prone a target, we prone a target
  if (!hasFleetOfFoot && proneChance > 0 && rollInOneHundred(proneChance)) {
    spellCast(game, 'Push', undefined, defender, {
      potency: 999,
      chance: proneChance,
    });
  }

  // first we get the diff between atk STR and def CON
  // next we use that to modify the con multiplier - if atk STR > def CON then the multiplier goes down and vice-versa
  // then we multiply by the def CON to get our 1/x
  // this means there's always a chance of c-stun, but high con and having higher CON than your attackers will mitigate it effectively
  let conMultiplier = damagePhysicalCstunConMultiplier;
  if (!attacker.items.equipment[ItemSlot.RightHand]) {
    conMultiplier -= traitLevelValue(attacker, 'StunningFist');
  }

  const defCon =
    getStat(defender, Stat.CON) *
    (1 + traitLevelValue(defender, 'CombatFortitude'));

  const atkStr = getStat(attacker, Stat.STR);

  const diff = atkStr - defCon;
  conMultiplier = Math.max(1, conMultiplier - diff);

  if (oneInX(defCon * conMultiplier) && !hasEffect(defender, 'Stun')) {
    messageSendLogToPlayer(defender, { message: "You've been knocked flat!" }, [
      MessageType.Combat,
    ]);

    effectAdd(defender, attacker, 'Stun', {
      effect: {
        duration: 3,
        extra: { disableMessages: true },
      },
    });
  }
}

function damagePhysicalShadowSwapAttempt(attacker: ICharacter): void {
  if (!visibilityCanHide(attacker)) return;
  if (!rollTraitValue(attacker, 'ShadowSwap')) return;

  messageSendLogToPlayer(attacker, {
    message: 'You swap places with your shadow!',
  });
  effectAdd(attacker, '', 'Hidden', {
    effect: { duration: -1 },
  });
}

function damagePhysicalItemEffectTry(
  game: IServerGame,

  attacker: ICharacter,
  defender: ICharacter,
  effect: IItemEffect,
) {
  // the hit that carries the effect may have just killed them
  if (isDead(defender)) return;

  if (effectExists(effect.name)) {
    if (rollInOneHundred(effect.chance ?? 100)) {
      effectAdd(defender, attacker, effect.name, {
        effect: {
          duration: effect.duration,
          extra: {
            potency: effect.potency,
          },
        },
      });
    }
  } else {
    spellCast(game, effect.name, attacker, defender, {
      potency: effect.potency,
      chance: effect.chance ?? 100,
    });
  }
}

function damagePhysicalResourceDurabilityDamage(
  attacker: ICharacter,
  defender: ICharacter,
  attackerItem: ISimpleItem,
): void {
  const { itemClass, type, condition } = itemPropertiesGet(attackerItem, [
    'itemClass',
    'type',
    'condition',
  ]);

  // I mean, don't use bottles to attack ore veins
  if (itemClass === ItemClass.Bottle) {
    messageSendLogToPlayer(
      attacker,
      { message: 'Your bottle is in critical condition!' },
      [MessageType.Combat],
    );

    itemConditionLose(attackerItem, condition ?? 20000, attacker);

    return;
  }

  const conditionDamage = damagePhysicalResourceConditionDamage;
  let modifierMultiplier = 1;

  if (defender.name.includes('vein')) {
    if (type !== Skill.Mace) modifierMultiplier = 2;
  } else {
    if (type === Skill.Mace || type === Skill.Staff) modifierMultiplier = 2;
  }

  itemConditionLose(
    attackerItem,
    conditionDamage * modifierMultiplier,
    attacker,
  );
}

function damagePhysicalAttackHandle(
  game: IServerGame,

  attacker: ICharacter,
  defender: ICharacter,
  args: PhysicalAttackArgs,
): PhysicalAttackReturn {
  if (isDead(defender)) return { isDead: true };

  const { isThrow, throwHand, isOffhand, isKick } = args;
  let { isPunch, isBackstab, damageMult } = args;
  let isAttackerVisible = visibilityCanSeeThroughStealthOf(defender, attacker);

  if (
    darknessIsDarkAt(defender.map, defender.x, defender.y) &&
    !hasEffect(defender, 'DarkVision')
  ) {
    isAttackerVisible = false;
  }

  if (!isAttackerVisible && hasEffect(defender, 'Debilitate')) {
    isBackstab = true;
  }

  if (!isBackstab && rollTraitValue(attacker, 'ShadowDaggers')) {
    messageSendLogToPlayer(attacker, {
      message: 'Your shadow daggers unsheathe themselves!',
    });
    isBackstab = true;
    args.backstabIgnoreRange = true;
  }

  args.attackerName = isAttackerVisible
    ? attacker?.name || 'somebody'
    : 'somebody';
  args.backstabIgnoreRange = args.backstabIgnoreRange ?? false;
  args.accuracyLoss = args.accuracyLoss ?? 0;
  args.damageClass = args.damageClass ?? DamageClass.Physical;
  args.offhandMultiplier = args.offhandMultiplier ?? 1;

  // this is a bit complicated, but how it works is offhands deal 20% damage by default
  if (isOffhand) {
    const reduction = damagePhysicalOffhandDamageReduction;
    args.offhandMultiplier =
      args.offhandMultiplier -
      reduction +
      traitLevelValue(attacker, 'OffhandFinesse');

    if (args.offhandMultiplier < 0.1) args.offhandMultiplier = 0.1;
  }

  const isAttackerPlayer = isPlayer(attacker);

  if (isDead(attacker) || isDead(defender)) {
    return { isDead: true };
  }

  engageInCombat(attacker);
  engageInCombat(defender);

  const attackerWeapon = damagePhysicalAttackerWeaponGet(attacker, args);
  const { type, secondaryType, itemClass, canShoot, damageClass } =
    itemPropertiesGet(attackerWeapon, [
      'type',
      'secondaryType',
      'itemClass',
      'canShoot',
      'damageClass',
    ]);

  // if weapon has a custom damage type, use it
  if (damageClass) args.damageClass = damageClass;

  if (
    isAttackerPlayer &&
    !itemCanGetBenefitsFrom(attacker as IPlayer, attackerWeapon)
  ) {
    messageSendLogToPlayer(
      attacker,
      { message: 'You feel a burning sensation in your hands!' },
      [MessageType.Combat],
    );
    return {};
  }

  // if we have a hands, it is always a punch
  if (HandsClasses.includes(itemClass as ArmorClass)) isPunch = true;

  // flag skills for the attack
  if (isAttackerPlayer) {
    const flagSkills = [type ?? Skill.Martial];
    if (secondaryType) flagSkills.push(secondaryType);
    if (isThrow) flagSkills.push(Skill.Throwing);
    if (!isAttackerVisible || isBackstab || hasEffect(attacker, 'Hidden')) {
      flagSkills.push(Skill.Thievery);
    }

    playerSkillFlag(attacker as IPlayer, flagSkills as Skill[]);
  }

  // if we have ammo equipped, shoot it if our weapon is pew-pew
  const ammo = attacker.items.equipment[ItemSlot.Ammo];
  const {
    shots,
    damageClass: ammoDamageClass,
    itemClass: ammoItemClass,
  } = itemPropertiesGet(ammo, ['damageClass', 'shots', 'itemClass']);

  if (canShoot && ammo && ammoItemClass !== ItemClass.Wand) {
    // if the ammo has a custom damage class, use that over everything else
    if (ammoDamageClass) {
      args.damageClass = ammoDamageClass;
    }

    const numShots = shots ?? 0;

    if (!rollTraitValue(attacker, 'EndlessQuiver')) {
      itemPropertySet(ammo, 'shots', numShots - 1);
      if (numShots - 1 <= 0) {
        equipmentSlotSet(attacker, ItemSlot.Ammo, undefined);
      }
    }
  }

  // if we have "wand ammo" equipped, we can use it to change damage class (for non-bows)
  if (
    !canShoot &&
    ammo &&
    ammoDamageClass &&
    ammoItemClass === ItemClass.Wand
  ) {
    args.damageClass = ammoDamageClass;
  }

  const levelDifference = attacker.level - defender.level;

  const attackerScope = damagePhysicalAttackerScopeGet(
    attacker,
    attackerWeapon,
    args,
    levelDifference,
  );
  const defenderScope = damagePhysicalDefenderScopeGet(defender);

  agroAdd(attacker, defender, 1);

  const lostAtkCondition = 1;
  itemConditionLose(attackerWeapon, lostAtkCondition, attacker);

  const resolveThrow = () => {
    if (!isThrow || !throwHand) return;
    damagePhysicalThrowResolve(
      attacker,
      defender,
      throwHand,
      attackerScope.weapon,
    );
  };

  const canDefend = defender.allegiance !== Allegiance.NaturalResource;

  // spend forever attempting to hit the target
  const didDodge = canDefend
    ? damagePhysicalDodgeTry(
        attacker,
        defender,
        attackerScope,
        defenderScope,
        args,
      )
    : false;
  if (didDodge) {
    resolveThrow();
    return { dodge: true };
  }

  const didArmorBlock = canDefend
    ? damagePhysicalArmorBlockTry(
        attacker,
        defender,
        attackerScope,
        defenderScope,
        args,
      )
    : false;
  if (didArmorBlock) {
    resolveThrow();
    return { block: true, blockedBy: 'armor' };
  }

  const didWeaponBlock = canDefend
    ? damagePhysicalWeaponBlockTry(
        attacker,
        defender,
        attackerScope,
        defenderScope,
        args,
      )
    : false;
  if (didWeaponBlock) {
    resolveThrow();
    return { block: true, blockedBy: 'weapon' };
  }

  const didShieldBlock = canDefend
    ? damagePhysicalShieldBlockTry(
        attacker,
        defender,
        attackerScope,
        defenderScope,
        args,
      )
    : false;
  if (didShieldBlock) {
    resolveThrow();
    return { block: true, blockedBy: 'shield' };
  }

  const didOffhandBlock = canDefend
    ? damagePhysicalOffhandBlockTry(
        attacker,
        defender,
        attackerScope,
        defenderScope,
        args,
      )
    : false;
  if (didOffhandBlock) {
    resolveThrow();
    return { block: true, blockedBy: 'offhand' };
  }

  // eyy, if you get here, that means you're out of hell. I mean, it means you can hit the target for real damage. probably.
  let damage = Math.floor(attackerScope.damage);

  damage += Math.floor(
    (damage * getStat(attacker, Stat.PhysicalBoostPercent)) / 100,
  );

  if (isOffhand && args.offhandMultiplier) {
    damage = Math.floor(damage * (args.offhandMultiplier ?? 0.2));
  }

  if (damage > 0) {
    const levelDifferenceModifier =
      clamp(
        attackerScope.level - defenderScope.level,
        -damagePhysicalLevelDifferenceRange,
        damagePhysicalLevelDifferenceRange,
      ) * damagePhysicalLevelDifferenceMultiplier;

    const mitigationModifier = Math.min(
      damagePhysicalMitigationMax,
      defenderScope.mitigation -
        defenderScope.mitigation * (levelDifferenceModifier / 100),
    );

    const mitigatedDamage = Math.floor(damage * (mitigationModifier / 100));
    damage -= mitigatedDamage;
  }

  // message nonsense
  let msg = '';

  if (attacker.items.equipment[ItemSlot.RightHand] && !isKick && !isPunch) {
    msg = `${args.attackerName} hits with a ${(itemClass || 'item').toLowerCase()}!`;
  } else if (isKick) {
    msg = `${args.attackerName} kicks you!`;
  } else if (itemClass === ItemClass.Claws) {
    msg = `${args.attackerName} claws you!`;
  } else {
    msg = `${args.attackerName} punches you!`;
  }

  let damageType = 'was a successful strike';
  let criticality = 2;

  if (attackerScope.isWeak) {
    damageType = 'was a grazing blow';
    criticality = 1;
    combatEffectSend(attacker, defender.uuid, CombatEffect.HitWeak);

    if (rollTraitValue(defender, 'SterlingArmor')) {
      damage = 0;
    }
  } else if (attackerScope.isStrong) {
    damageType = 'left a grievous wound';
    criticality = 4;
    combatEffectSend(attacker, defender.uuid, CombatEffect.HitStrong);
  } else {
    combatEffectSend(attacker, defender.uuid, CombatEffect.HitNormal);
  }

  damageMult ??= 1;

  const attackerUsesRage =
    settingClassConfigGet<'castResource'>(
      attacker.baseClass,
      'castResource',
    ) === 'Rage';

  let isEnraged = false;
  const consumingRage = traitLevel(attacker, 'ConsumingRage');
  if (
    consumingRage &&
    attackerUsesRage &&
    attacker.mp.current > 30 &&
    rollInOneHundred(30)
  ) {
    isEnraged = true;
    damageMult += 0.2;
    manaDamage(attacker, 20);
  }

  if (isBackstab) {
    const bonusMultiplier = 1.5 + traitLevelValue(attacker, 'BetterBackstab');
    damageMult += bonusMultiplier;
  }

  const attackerOffhand = attacker.items.equipment[ItemSlot.LeftHand];
  if (attackerOffhand && isShield(attackerOffhand)) {
    damageMult += traitLevelValue(attacker, 'ShieldForce');
  }

  damage = Math.floor(damage * damageMult);

  const damageArgs: DamageArgs = {
    damage,
    damageClass: args.damageClass || DamageClass.Physical,
    isMelee: true,
    attackerDamageMessage:
      damage > 0
        ? `Your ${isEnraged ? 'enraged ' : ''}attack ${damageType}!`
        : '',
    defenderDamageMessage: msg,
    attackerWeapon,
    isRanged: attackerScope.attackerDamageStat === Stat.DEX,
    isWeak: attackerScope.isWeak,
    isStrong: attackerScope.isStrong,
    isAttackerVisible,
  };

  let totalDamageDealt = combatDamageModify(attacker, defender, damageArgs);

  if (defender.allegiance === Allegiance.NaturalResource) {
    totalDamageDealt = criticality;
    damagePhysicalResourceDurabilityDamage(attacker, defender, attackerWeapon);
  }

  damageArgs.damage = totalDamageDealt;
  damageArgs.attackNum = args.attackNum ?? 0;

  damagePhysicalStunAttempt(game, attacker, defender, attackerWeapon);
  damagePhysicalShadowSwapAttempt(attacker);

  combatDamageDeal(game, attacker, defender, damageArgs);

  // if we're singing, try to do offensive encore
  if (hasEffect(attacker, 'Singing')) {
    const encoreBoost = traitLevelValue(attacker, 'OffensiveEncore');
    mana(attacker, encoreBoost);
  }

  // if our ammo was shot and can apply an effect, we give it a spin
  // we must have a bow to trigger ammo effects, it does not work for wand
  // similarly, we must have a melee weapon to trigger wand effects, but not ammo
  if (
    (canShoot && ammo && ammoItemClass !== ItemClass.Wand) ||
    (!canShoot && ammo && ammoItemClass === ItemClass.Wand)
  ) {
    const ammoStrikeEffect: IItemEffect | undefined = itemPropertyGet(
      ammo,
      'strikeEffect',
    );

    if (ammoStrikeEffect) {
      damagePhysicalItemEffectTry(game, attacker, defender, ammoStrikeEffect);
    }
  }

  const { strikeEffect: weaponStrikeEffect, encrustItem } = itemPropertiesGet(
    attackerWeapon,
    ['strikeEffect', 'encrustItem'],
  );

  // if it has an encrust strike effect, we apply it
  if (encrustItem) {
    const realEncrustItem = itemCreate(encrustItem);
    const encrustGive: IItemEncrust | undefined = itemPropertyGet(
      realEncrustItem,
      'encrustGive',
    );

    if (encrustGive?.strikeEffect) {
      damagePhysicalItemEffectTry(
        game,
        attacker,
        defender,
        encrustGive.strikeEffect,
      );
    }
  }

  // if our weapon has a strike effect, we apply it
  if (weaponStrikeEffect) {
    damagePhysicalItemEffectTry(game, attacker, defender, weaponStrikeEffect);
  }

  resolveThrow();

  if (totalDamageDealt <= 0) return { noDamage: true };

  if (isAttackerPlayer && canGainSkillFromTarget(defender)) {
    playerSkillGainCurrent(attacker as IPlayer, 1 / (args.numAttacks ?? 1));
  }

  return {
    hit: true,
    damage: totalDamageDealt,
    damageType: args.damageClass,
  };
}

// do a physical attack, and if possible, do it from the offhand too
export function damagePhysicalAttack(
  game: IServerGame,

  attacker: ICharacter,
  defender: ICharacter,
  args: PhysicalAttackArgs,
): PhysicalAttackReturn {
  // each swing gets its own copy, since resolving an attack writes into its args
  const res = damagePhysicalAttackHandle(game, attacker, defender, { ...args });

  const {
    returnsOnThrow,
    offhand,
    itemClass: offhandItemClass,
  } = itemPropertiesGet(attacker.items.equipment[ItemSlot.LeftHand], [
    'returnsOnThrow',
    'offhand',
    'itemClass',
  ]);

  const canOffhand =
    offhand ||
    traitLevel(attacker, 'BalancedGrip') ||
    (traitLevel(attacker, 'DaggerExcellence') &&
      offhandItemClass === ItemClass.Dagger);

  const shouldOffhandAttackAsWell =
    (!args.isThrow && !args.isKick && !args.isPunch) ||
    (args.isThrow && (returnsOnThrow || traitLevel(attacker, 'BoomerangArm')));

  if (
    shouldOffhandAttackAsWell &&
    canOffhand &&
    attacker.items.equipment[ItemSlot.RightHand] &&
    attacker.items.equipment[ItemSlot.LeftHand]
  ) {
    damagePhysicalAttackHandle(game, attacker, defender, {
      ...args,
      isOffhand: true,
      throwHand: ItemSlot.LeftHand,
    });
  }

  movementFaceTowards(attacker, defender);

  return res;
}
