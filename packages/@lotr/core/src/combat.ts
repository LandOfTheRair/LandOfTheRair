import { isNumber, random, sample } from 'lodash';

import {
  engageInCombat,
  getStat,
  hasLearned,
  isDead,
  isPlayer,
  mana,
  takeDamage,
  rollTraitValue,
} from '@lotr/characters';
import {
  itemPropertyGet,
  settingClassConfigGet,
  settingGameGet,
  traitLevelValue,
} from '@lotr/content';
import { getEffect, hasEffect } from '@lotr/effects';
import {
  effectAdd,
  effectsHandleOutgoing,
  effectsModifyIncomingDamage,
} from '@lotr/effects-engine';
import type {
  CombatEffect,
  DamageArgs,
  ICharacter,
  IPlayer,
  IServerGame,
  MagicalAttackArgs,
  OnesidedDamageArgs,
  PhysicalAttackArgs,
  PhysicalAttackReturn,
} from '@lotr/interfaces';
import {
  Allegiance,
  DamageClass,
  GameServerResponse,
  ItemClass,
  ItemSlot,
  MessageType,
  SoundEffect,
  Stat,
} from '@lotr/interfaces';
import {
  messageFormat,
  messageSendLogToPlayer,
  messageSendLogToRadius,
} from '@lotr/messages';
import { rollInOneHundred } from '@lotr/rng';
import { transmissionResponseSendPlayer } from '@lotr/transmission';
import { targetGetPossibleAOE } from '@lotr/visibility';
import { worldGetMapAndState } from '@lotr/world';
import { agroAdd } from './agro';
import { damagePhysicalAttack } from './damagephysical';
import { deathDie, deathKill } from './death';
import { itemConditionLose } from './itemcondition';
import { spellCast } from './spellcast';

let combatMagicCriticalMultiplier = 2;
let combatWillSaveThresholdDefault = 20;
let combatWillSavePercentDefault = 30;

export function combatSettingsLoad(): void {
  combatMagicCriticalMultiplier =
    settingGameGet('combat', 'magicCriticalMultiplier') ?? 2;
  combatWillSaveThresholdDefault =
    settingGameGet('combat', 'willSaveThresholdDefault') ?? 20;
  combatWillSavePercentDefault =
    settingGameGet('combat', 'willSavePercentDefault') ?? 30;
}

export function combatEffectSend(
  target: ICharacter,
  defenderUUID: string,
  effect: CombatEffect,
): void {
  transmissionResponseSendPlayer(
    target as IPlayer,
    GameServerResponse.PlayCFX,
    { defenderUUID, effect },
  );
}

export function combatDamageModify(
  attacker: ICharacter | undefined,
  defender: ICharacter,
  args: DamageArgs,
): number {
  const baseDamage = args.damage;
  const isHeal = baseDamage < 0;

  // let mitigatedPercent = 0;
  let totalDamage = args.damage;

  if (attacker) {
    if (!args.isMelee) {
      totalDamage += Math.floor(
        (totalDamage *
          getStat(attacker, `${args.damageClass}BoostPercent` as Stat)) /
          100,
      );
      totalDamage += Math.floor(
        (totalDamage * getStat(attacker, Stat.MagicalBoostPercent)) / 100,
      );
    }
  }

  if (!isHeal) {
    // check for resistance to the damage type
    const damageReduced = getStat(
      defender,
      `${args.damageClass}Resist` as Stat,
    );
    totalDamage -= damageReduced;

    // non-physical attacks are magical
    if (
      !args.isMelee &&
      args.damageClass !== DamageClass.GM &&
      args.damageClass !== DamageClass.Sonic
    ) {
      const magicReduction = getStat(defender, Stat.MagicalResist);
      totalDamage -= magicReduction;
    }

    if (totalDamage < 0) totalDamage = 0;

    // boost healing
  } else if (attacker) {
    totalDamage += Math.floor(
      (totalDamage * getStat(attacker, Stat.HealingBoostPercent)) / 100,
    );
  }

  if (attacker) {
    const damageFactor = getStat(attacker, Stat.DamageFactor);
    totalDamage *= damageFactor;
  }

  // clone the args so we dont accidentally override something
  const damageArgs = Object.assign({}, args);
  damageArgs.damage = totalDamage;
  totalDamage = effectsModifyIncomingDamage(defender, attacker, damageArgs);

  if (isNaN(totalDamage)) totalDamage = 0;

  return Math.floor(totalDamage);
}

function combatSfxDetermine({
  itemClass,
  isMelee,
  damage,
}: {
  itemClass: string;
  isMelee?: boolean;
  damage: number;
}): SoundEffect | undefined {
  if (damage < 0) return;
  if (itemClass === ItemClass.Blunderbuss) {
    return SoundEffect.CombatSpecialBlunderbuss;
  }

  return isMelee ? SoundEffect.CombatHitMelee : SoundEffect.CombatHitSpell;
}

function combatElementalDebuffGet(
  damageClass: DamageClass,
): [string, string, string] {
  switch (damageClass) {
    case DamageClass.Energy:
      return ['BuildupEnergy', 'Overcharged', 'RecentlyOvercharged'];
    case DamageClass.Fire:
      return ['BuildupHeat', 'Burning', 'RecentlyBurned'];
    case DamageClass.Ice:
      return ['BuildupChill', 'Chilled', 'RecentlyChilled'];
    case DamageClass.Acid:
      return ['BuildupAcid', 'Corroded', 'RecentlyCorroded'];
    case DamageClass.Water:
      return ['BuildupWater', 'Suffocating', 'RecentlySuffocated'];
    case DamageClass.Lightning:
      return ['BuildupElectricity', 'TeslaCoil', 'RecentlyShocked'];
  }

  return ['', '', ''];
}

function combatElementalDebuffApply(
  defender: ICharacter,
  damageClass: DamageClass,
  damage: number,
  source?: ICharacter | undefined,
): void {
  if (damage === 0) return;

  const [buildup, burst, recently] = combatElementalDebuffGet(damageClass);
  if (!buildup || !burst || !recently) return;

  if (
    hasEffect(defender, burst) ||
    hasEffect(defender, recently) ||
    (burst === 'Chilled' && hasEffect(defender, 'Frozen'))
  ) {
    return;
  }

  const buildupEffect = getEffect(defender, buildup);
  if (!buildupEffect) {
    const { buildUpDecay, buildUpCurrent, buildUpMax, buildUpScale } =
      settingGameGet('combat');

    effectAdd(defender, source ?? '', buildup, {
      effect: {
        extra: {
          buildUpDecay: buildUpDecay ?? 3,
          buildUpCurrent: 25 + (buildUpCurrent ?? 5),
          buildUpMax:
            (buildUpMax ?? 200) + defender.level * (buildUpScale ?? 10),
        },
      },
    });
  }
}

// this function directly deals damage without modifying it - the only place this should be called are the damage helpers
export function combatDamageDeal(
  game: IServerGame,
  attacker: ICharacter | undefined,
  defender: ICharacter,
  args: DamageArgs,
): void {
  if (isDead(defender)) return;

  // npc on npc violence improvements, which heals (negative damage) are not part of
  if (
    attacker &&
    defender &&
    args.damage > 0 &&
    !isPlayer(attacker) &&
    !isPlayer(defender)
  ) {
    const npcViolenceMultiplier =
      settingGameGet('combat', 'npcViolenceMultiplier') ?? 5;
    args.damage *= npcViolenceMultiplier;
  }

  const {
    damage,
    attackerWeapon,
    isHeal,
    isMelee,
    isOverTime,
    hasBeenReflected,
    damageClass,
    attackerDamageMessage,
    defenderDamageMessage,
    customSfx,
  } = args;

  if (isNaN(damage)) return;

  const reflectPhysical = getStat(defender, Stat.PhysicalReflect);
  const reflectMagical = getStat(defender, Stat.MagicalReflect);

  if (
    attacker &&
    damage > 0 &&
    reflectPhysical > 0 &&
    damageClass === DamageClass.Physical &&
    !hasBeenReflected
  ) {
    combatDamageDeal(game, defender, attacker, {
      damage: Math.min(damage, reflectPhysical),
      damageClass: DamageClass.Physical,
      hasBeenReflected: true,
      defenderDamageMessage: '%0 reflected your attack!',
    });
  }

  if (
    attacker &&
    damage > 0 &&
    reflectMagical > 0 &&
    damageClass !== DamageClass.Physical &&
    !hasBeenReflected
  ) {
    combatDamageDeal(game, defender, attacker, {
      damage: Math.min(damage, reflectMagical),
      damageClass,
      hasBeenReflected: true,
      defenderDamageMessage: '%0 reflected your attack!',
    });
  }

  // if no damage, bail
  if (attacker && attacker !== defender && damage === 0) {
    messageSendLogToPlayer(
      attacker,
      {
        message: 'Your attack did no visible damage!',
        logInfo: {
          type: 'hit-physical',
          uuid: attacker ? attacker.uuid : '???',
          weapon: attackerWeapon ? attackerWeapon.name : '???',
          damage: 0,
          monsterName: defender.name,
        },
      },
      [MessageType.Combat, MessageType.Self, MessageType.Blocked],
    );

    agroAdd(defender, attacker, 1);
  }

  const absDmg = Math.round(Math.abs(damage));
  const dmgString = isHeal ? 'health' : `${damageClass} damage`;

  const otherClass = isHeal ? MessageType.Heal : MessageType.Hit;
  const damageType = isMelee ? MessageType.Melee : MessageType.Magic;

  const itemClass =
    itemPropertyGet(attackerWeapon, 'itemClass') ?? ItemClass.Rock;

  // tell the attacker something's going on
  if (attackerDamageMessage && attacker) {
    const secondaryClass =
      attacker !== defender ? MessageType.Self : MessageType.Other;

    const formattedAtkMessage = messageFormat(attacker, attackerDamageMessage, [
      defender,
    ]);

    const messageTypes = [
      MessageType.Combat,
      secondaryClass,
      otherClass,
      damageType,
    ];
    if (isOverTime) messageTypes.push(MessageType.OutOvertime);

    messageSendLogToPlayer(
      attacker,
      {
        message: `${formattedAtkMessage} [${absDmg} ${dmgString}]`,
        sfx:
          (args?.attackNum ?? 0) > 0
            ? undefined
            : customSfx || combatSfxDetermine({ itemClass, isMelee, damage }),
        logInfo: {
          type: 'damage',
          uuid: attacker ? attacker.uuid : '???',
          weapon: attackerWeapon ? itemClass : args.damageClass || '???',
          damage,
          monsterName: defender.name,
        },
      },
      messageTypes,
    );
  }

  // let the defender know they got hit or something
  if (defenderDamageMessage && defender && attacker !== defender) {
    const formattedDefMessage = messageFormat(defender, defenderDamageMessage, [
      attacker,
    ]);

    const messageTypes = [
      MessageType.Combat,
      MessageType.Other,
      otherClass,
      damageType,
    ];
    if (isOverTime) messageTypes.push(MessageType.InOvertime);

    messageSendLogToPlayer(
      defender,
      {
        message: `${formattedDefMessage} [${absDmg} ${dmgString}]`,
        logInfo: {
          type: 'damage',
          uuid: attacker ? attacker.uuid : '???',
          weapon: attackerWeapon ? itemClass : args.damageClass || '???',
          damage,
          monsterName: attacker ? attacker.name : '???',
        },
      },
      messageTypes,
    );
  }

  // add agro = to damage
  if (attacker && args.damage > 0) {
    agroAdd(attacker, defender, args.damage ?? 1);
  }

  // finally, absolutely finally, we can do some damage
  takeDamage(defender, args.damage);

  // handle outgoing effects that happen post-damage
  if (attacker && !hasBeenReflected) {
    effectsHandleOutgoing(attacker, defender, args);
  }

  // try to do some debuffing based on damage element
  combatElementalDebuffApply(defender, args.damageClass, args.damage, attacker);

  // notify the ai if needed
  if (!isPlayer(defender)) {
    const ai = worldGetMapAndState(defender.map)
      .state?.getNPCSpawner(defender.uuid)
      ?.getNPCAI(defender.uuid);
    ai?.damageTaken({ damage, attacker });
  }

  // lets see if they died
  const wasFatal = isDead(defender);
  if (wasFatal) {
    // if there was an attacker, we send a lot of messages
    if (attacker) {
      // let the killer know they murdered someone
      let verb = 'killed';
      if (defender.allegiance === Allegiance.NaturalResource) {
        verb = 'shredded';
        if (defender.name.includes('tree')) verb = 'took down';
        if (defender.name.includes('vein')) verb = 'smashed';
      }

      // let the defender know they were killed in an aoe
      messageSendLogToRadius(
        defender,
        4,
        {
          message: `%0 was ${verb} by %1!`,
          sfx: isPlayer(defender)
            ? SoundEffect.CombatDie
            : SoundEffect.CombatKill,
          except: [defender.uuid, attacker.uuid],
        },
        [
          MessageType.Combat,
          MessageType.NotMe,
          MessageType.Kill,
          isPlayer(defender) ? MessageType.Player : MessageType.NPC,
        ],
        [defender, attacker],
      );

      const setTargetArgs = isNumber(args.attackNum)
        ? {}
        : { setTarget: null, overrideIfOnly: defender.uuid };

      const killMsg = messageFormat(attacker, `You ${verb} %0!`, [defender]);
      messageSendLogToPlayer(attacker, {
        message: killMsg,
        sfx: isPlayer(defender)
          ? SoundEffect.CombatDie
          : SoundEffect.CombatKill,
        ...setTargetArgs,
      });

      // let the target know they died
      const dieMsg = messageFormat(defender, 'You were killed by %0!', [
        attacker,
      ]);
      messageSendLogToPlayer(
        defender,
        {
          message: dieMsg,
          setTarget: null,
          sfx: SoundEffect.CombatDie,
        },
        [MessageType.Combat, MessageType.Other, MessageType.Kill],
      );

      // killllllllllllllllllll
      deathKill(attacker, defender);

      // but everyone die()s
      deathDie(game, defender, attacker);

      // otherwise, we just let everyone know this person died. probably their own fault. probably.
    } else {
      messageSendLogToRadius(
        defender,
        4,
        {
          message: `${defender.name} was killed!`,
          sfx: isPlayer(defender)
            ? SoundEffect.CombatDie
            : SoundEffect.CombatKill,
          except: [defender.uuid],
        },
        [MessageType.Combat, MessageType.Self, MessageType.Kill],
      );

      messageSendLogToPlayer(
        defender,
        {
          message: 'You were killed!',
          sfx: SoundEffect.CombatDie,
          setTarget: null,
        },
        [MessageType.Combat, MessageType.Other, MessageType.Kill],
      );

      deathDie(game, defender);
    }
  }
}

export function combatItemDamageRandom(
  character: ICharacter,
  loss: number,
): void {
  const allEquipment = Object.keys(character.items.equipment)
    .filter(
      (slot) => ![ItemSlot.Potion, ItemSlot.Ammo].includes(slot as ItemSlot),
    )
    .map((i) => character.items.equipment[i as ItemSlot])
    .filter(Boolean)
    .filter((item) => (item?.mods.condition ?? 20000) > 0);

  const itemToDamage = sample(allEquipment);
  if (itemToDamage) {
    const durabilityLoss = isPlayer(character) ? loss : loss * 5;
    itemConditionLose(itemToDamage, durabilityLoss, character);
    messageSendLogToPlayer(character, {
      message: `Your ${itemPropertyGet(itemToDamage, 'itemClass')?.toLowerCase() ?? 'item'} takes corrosion damage!`,
    });
  }
}

export function combatMagicalAttack(
  game: IServerGame,
  attacker: ICharacter | undefined,
  defender: ICharacter,
  args: MagicalAttackArgs = {},
): void {
  if (isDead(defender)) return;

  let startDamage = args.damage ?? 0;

  // only engage in combat if damage > 0
  if (startDamage > 0) {
    if (attacker) engageInCombat(attacker);
    engageInCombat(defender);
  }

  // try to do critical damage if possible
  if (
    attacker &&
    rollInOneHundred(getStat(attacker, Stat.SpellCriticalPercent))
  ) {
    startDamage *= combatMagicCriticalMultiplier;
  }

  // try to do a WIL save if possible, default is a 20/30 save
  if (args.spellData && startDamage > 0) {
    const { willSaveThreshold, willSavePercent } = args.spellData;
    const defWIL = getStat(defender, Stat.WIL);

    if (
      random(0, defWIL) >= (willSaveThreshold ?? combatWillSaveThresholdDefault)
    ) {
      startDamage -=
        (startDamage * (willSavePercent ?? combatWillSavePercentDefault)) / 100;
    }
  }

  // modify the spell damage before inflicting int
  const damage = combatDamageModify(attacker, defender, {
    damage: startDamage,
    damageClass: args.damageClass || DamageClass.Physical,
    hasBeenReflected: args.hasBeenReflected,
  });

  // and, do the damage
  combatDamageDeal(game, attacker, defender, {
    damage: args.damageClass === DamageClass.Heal ? -Math.abs(damage) : damage,
    damageClass: args.damageClass || DamageClass.Physical,
    customSfx: args.sfx,
    isHeal: damage < 0 || args.damageClass === DamageClass.Heal,
    isOverTime: args.isOverTime,
    attackerDamageMessage: args.atkMsg,
    defenderDamageMessage: args.defMsg,
    attackNum: args.attackNum,
    hasBeenReflected: args.hasBeenReflected,
  });

  if (args.damageClass === DamageClass.Acid) {
    combatItemDamageRandom(defender, 10);
  }

  // send combat effects for heals and stuff
  if (attacker && !args.isAoE && !args.isOverTime) {
    combatEffectSend(
      attacker,
      defender.uuid,
      `hit-${damage > 0 ? 'magic' : 'heal'}` as CombatEffect,
    );
  }
}

export function combatOnesidedDamageDeal(
  game: IServerGame,
  defender: ICharacter,
  {
    damage,
    damageClass,
    damageMessage,
    suppressIfNegative,
    overrideSfx,
  }: OnesidedDamageArgs,
): void {
  if (!defender || isDead(defender)) return;

  // it _could_ be a heal...
  if (damage > 0) {
    engageInCombat(defender);
  }

  const modifiedDamage = combatDamageModify(undefined, defender, {
    damage,
    damageClass,
  });

  takeDamage(defender, modifiedDamage);

  if ((modifiedDamage <= 0 && !suppressIfNegative) || modifiedDamage > 0) {
    messageSendLogToPlayer(
      defender,
      {
        message: `${damageMessage} [${modifiedDamage} ${damageClass} damage]`,
        sfx: overrideSfx,
      },
      [MessageType.Combat, MessageType.Other, MessageType.Hit],
    );
  }

  if (isDead(defender)) {
    messageSendLogToPlayer(
      defender,
      { message: 'You died!', sfx: SoundEffect.CombatDie },
      [MessageType.Combat, MessageType.Other, MessageType.Kill],
    );

    messageSendLogToRadius(
      defender,
      5,
      {
        message: '%0 was slain!',
        sfx: isPlayer(defender)
          ? SoundEffect.CombatDie
          : SoundEffect.CombatKill,
        except: [defender.uuid],
      },
      [
        MessageType.Combat,
        MessageType.NotMe,
        MessageType.Kill,
        isPlayer(defender) ? MessageType.Player : MessageType.NPC,
      ],
      [defender],
    );

    deathDie(game, defender);
  }
}

// do damage from one person to another, physically
export function combatPhysicalAttack(
  game: IServerGame,
  attacker: ICharacter,
  defender: ICharacter,
  args: PhysicalAttackArgs = {},
): PhysicalAttackReturn {
  const res = damagePhysicalAttack(game, attacker, defender, args);

  const gainsManaOnHitOrDodge = settingClassConfigGet<'gainsManaOnHitOrDodge'>(
    attacker.baseClass,
    'gainsManaOnHitOrDodge',
  );

  if (gainsManaOnHitOrDodge) {
    if (res.block || res.dodge) {
      mana(attacker, settingGameGet('character', 'warriorDodgeRegen') ?? 5);
    }

    if (res.hit) {
      mana(attacker, settingGameGet('character', 'warriorHitRegen') ?? 3);
    }
  }

  const drainChance = traitLevelValue(attacker, 'DrainSlash');
  if (
    hasLearned(attacker, 'Drain') &&
    drainChance > 0 &&
    rollInOneHundred(drainChance)
  ) {
    spellCast(game, 'Drain', attacker, defender);
  }

  const asperChance = traitLevelValue(attacker, 'AsperSlash');
  if (
    hasLearned(attacker, 'Asper') &&
    asperChance > 0 &&
    rollInOneHundred(asperChance)
  ) {
    spellCast(game, 'Asper', attacker, defender);
  }

  attacker.lastTargetUUID = defender.uuid;

  return res;
}

export function combatArrowBounceAttempt(
  game: IServerGame,
  attacker: ICharacter,
  defender: ICharacter,
  args: PhysicalAttackArgs = {},
) {
  if (!rollTraitValue(attacker, 'BouncingArrows')) {
    return;
  }

  // bouncing arrows
  const nearby = targetGetPossibleAOE(attacker, attacker, 4).filter(
    (x) => x !== defender,
  );

  const bounceTo = sample(nearby);
  if (bounceTo) {
    combatPhysicalAttack(game, attacker, bounceTo, args);
  }
}
