import type { Player } from '@lotr/db';
import { dbWorldSpellMultiplierGet } from '@lotr/db';
import { cloneDeep, random, sum } from 'lodash';

import {
  castStat,
  getSkillLevel,
  getStat,
  isDead,
  isPlayer,
  targetCheckForHostility,
  oneToStat,
} from '@lotr/characters';
import {
  itemPropertiesGet,
  settingClassConfigGet,
  settingGameGet,
  spellGet,
  traitLevelValue,
  effectGet,
} from '@lotr/content';
import { getEffect, getEffectPotency, hasEffect } from '@lotr/effects';
import { calcSkillLevelForCharacter } from '@lotr/exp';
import type {
  BaseSpell,
  ICharacter,
  IItemEffect,
  IMacroCommandArgs,
  IPlayer,
  ISpellData,
  IServerGame,
  IStatusEffectData,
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
import { consoleError } from '@lotr/logger';
import { diceRoll, rollInOneHundred } from '@lotr/rng';
import { messageSendLogToPlayer, messageSendSimple } from '@lotr/messages';
import { effectAdd } from '@lotr/effects-engine';
import { agroAdd } from './agro';
import { playerSkillFlag, playerSkillGainCurrent } from './playerskill';
import { combatMagicalAttack } from './combat';

let spellDazedDivisor = 2;
let spellEncumberedDivisor = 2;
let spellSkillGainedPerCast = 1;
let spellSkillGainedPerAOECast = 0.01;

const spellRefs: Record<string, BaseSpell> = {};

export function spellRefAdd(key: string, spellRef: BaseSpell): void {
  spellRefs[key] = spellRef;
}

export function spellSettingsLoad(): void {
  spellDazedDivisor = settingGameGet('spell', 'dazedDivisor') ?? 2;
  spellEncumberedDivisor = settingGameGet('spell', 'encumberedDivisor') ?? 2;
  spellSkillGainedPerCast = settingGameGet('spell', 'skillGainedPerCast') ?? 1;
  spellSkillGainedPerAOECast =
    settingGameGet('spell', 'skillGainedPerAOECast') ?? 0.01;
}

// get the ref to the spell for casting
export function spellRefGet(key: string): BaseSpell {
  return spellRefs[key]!;
}

function spellPotencyMultiplierGet(spellData: ISpellData): number {
  return (
    dbWorldSpellMultiplierGet(spellData.spellName) ||
    spellData.potencyMultiplier ||
    1
  );
}

// get the potency for the spell based on caster/target
export function spellPotencyGet(
  caster: ICharacter | undefined,
  target: ICharacter | undefined,
  spellData: ISpellData,
): number {
  if (!caster) return 1;

  const castSkill = settingClassConfigGet<'castSkill'>(
    caster.baseClass,
    'castSkill',
  );

  const isStatic = spellData.spellMeta?.staticPotency;

  let skillsToAverage: Skill[] = [castSkill] as Skill[];
  if (!castSkill) {
    if (caster.items.equipment[ItemSlot.RightHand]) {
      const { type, secondaryType } = itemPropertiesGet(
        caster.items.equipment[ItemSlot.RightHand],
        ['type', 'secondaryType'],
      );
      skillsToAverage = [type, secondaryType] as Skill[];
    } else {
      skillsToAverage = [Skill.Martial];
    }
  }

  skillsToAverage = skillsToAverage.filter(Boolean);

  const baseSkillValue = Math.floor(
    sum(skillsToAverage.map((skill) => getSkillLevel(caster, skill) + 1)) /
      skillsToAverage.length,
  );

  if (spellData.spellMeta.useSkillAsPotency) {
    return Math.floor(baseSkillValue * spellPotencyMultiplierGet(spellData));
  }

  const baseStat = getStat(caster, castStat(caster));
  const statMult = caster ? baseStat : 1;

  const bonusRolls = isStatic
    ? 0
    : random(spellData.bonusRollsMin ?? 0, spellData.bonusRollsMax ?? 0);

  const basePotency = diceRoll(baseSkillValue + bonusRolls, statMult);
  let retPotency = isStatic ? baseSkillValue * statMult : basePotency;

  let maxMult = 1;
  (spellData.skillMultiplierChanges || []).forEach(([baseSkill, mult]) => {
    if (baseSkillValue < baseSkill!) return;
    maxMult = mult!;
  });

  retPotency *= maxMult;
  retPotency *= spellPotencyMultiplierGet(spellData);

  if (spellData.spellMeta.doesAttack) {
    const arcaneHunger = getEffect(caster, 'ArcaneHunger');
    if (arcaneHunger) {
      const charges = arcaneHunger.effectInfo.charges ?? 0;
      retPotency += retPotency * (charges / 10);
    }
  }

  // encumberance cuts potency exactly in half
  if (hasEffect(caster, 'Encumbered')) {
    retPotency /= spellEncumberedDivisor;
  }

  if (
    hasEffect(caster, 'Dazed') &&
    rollInOneHundred(getEffectPotency(caster, 'Dazed'))
  ) {
    retPotency /= spellDazedDivisor;
    messageSendLogToPlayer(
      caster,
      { message: 'You struggle to concentrate!' },
      [MessageType.Miscellaneous],
    );
  }

  return Math.max(1, Math.floor(retPotency));
}

// gain skill for casting a spell
function spellSkillGain(caster: ICharacter, spellData: ISpellData): void {
  const skillGain = settingClassConfigGet<'castSkill'>(
    caster.baseClass,
    'castSkill',
  );
  if (!skillGain) return;

  const skillLevel = calcSkillLevelForCharacter(caster, skillGain);
  if (skillLevel > (spellData.maxSkillForGain ?? 0)) return;

  const skillsFlagged =
    hasEffect(caster, 'Hidden') && skillGain !== Skill.Thievery
      ? [skillGain, Skill.Thievery]
      : [skillGain];

  const skillGained = spellData.spellMeta.aoe
    ? spellSkillGainedPerAOECast
    : spellSkillGainedPerCast;
  playerSkillFlag(caster as Player, skillsFlagged);
  playerSkillGainCurrent(caster as Player, skillGained);
}

export function spellCanCast(
  character: ICharacter,
  spellName: string,
): boolean {
  if ((character as IPlayer).allegiance === Allegiance.GM) return true;
  return Date.now() > (character.spellCooldowns?.[spellName] ?? 0);
}

function spellCooldownSet(
  character: ICharacter,
  spellName: string,
  spellData: ISpellData,
): void {
  if (!spellData.cooldown) return;

  character.spellCooldowns ??= {};
  character.spellCooldowns[spellName] =
    Date.now() + 1000 * (spellData.cooldown ?? 0);
}

export function spellCooldownReset(character: ICharacter, spellName: string) {
  delete character.spellCooldowns?.[spellName];
}

export function spellCastVFX(
  spell: string,
  caster: ICharacter | undefined,
  x: number,
  y: number,
  map: string,
) {
  const spellData = spellGet(spell, `CS:${caster?.name}`)!;
  if (!spellData) {
    consoleError(
      'SpellManager',
      new Error(`Tried to cast invalid spell ${spell}.`),
      `caster: ${caster?.name}`,
    );
    return;
  }

  const spellRef = spellRefGet(spell);
  if (!spellRef) {
    consoleError(
      'SpellManager',
      new Error(`Tried to ref invalid spell ${spell}.`),
      `caster: ${caster?.name}`,
    );
    return;
  }

  spellRef.showAoEVFX(caster, x, y, map);
}

function spellOverridesSeek(
  caster: ICharacter,
  spellData: ISpellData,
  overrides: Partial<IItemEffect>,
): Partial<IItemEffect> {
  if (spellData.spellName === 'MagicMissile') {
    if (traitLevelValue(caster, 'SonicMissiles')) {
      overrides.damageClass = DamageClass.Sonic;
    }
  }

  return overrides;
}

// check for arcane hunger
function spellArcaneHungerHandle(caster: ICharacter, spellData: ISpellData) {
  if (!spellData.spellMeta.doesAttack) return;

  const arcaneHungerSet = traitLevelValue(caster, 'ArcaneHunger');

  if (arcaneHungerSet > 0) {
    const existingEffect = getEffect(caster, 'ArcaneHunger');

    const arcaneHungerMax = 3 + Math.floor(caster.level / 4);

    const chargeSet = Math.min(
      arcaneHungerMax,
      1 + (existingEffect?.effectInfo.charges ?? 0),
    );

    effectAdd(caster, caster, 'ArcaneHunger', {
      effect: {
        extra: {
          charges: chargeSet,
        },
      },
    });
  }
}

// cast a spell!
export function spellCast(
  game: IServerGame,
  spell: string,
  caster: ICharacter | undefined = undefined,
  target: ICharacter | undefined = undefined,
  override: Partial<IItemEffect> = {},
  callbacks?: any,
  originalArgs?: Partial<IMacroCommandArgs>,
  targetsPosition?: { x: number; y: number; map: string },
): void {
  if (!caster && !target && !targetsPosition) return;

  if (target && isDead(target)) return;

  const spellData = spellGet(spell, `CS:${caster?.name}`)!;
  if (!spellData) {
    consoleError(
      'SpellManager',
      new Error(`Tried to cast invalid spell ${spell}.`),
      `caster: ${caster?.name}`,
    );
    return;
  }

  const spellRef = spellRefGet(spell);
  if (!spellRef) {
    consoleError(
      'SpellManager',
      new Error(`Tried to ref invalid spell ${spell}.`),
      `caster: ${caster?.name}`,
    );
    return;
  }

  if (caster) {
    override = spellOverridesSeek(caster, spellData, override);
  }

  if (caster && isPlayer(caster)) {
    const castSkill = settingClassConfigGet<'castSkill'>(
      caster.baseClass,
      'castSkill',
    );

    // classes without a cast skill keep the weapon skills their attack flagged
    if (castSkill) playerSkillFlag(caster as IPlayer, castSkill);
  }

  // send messages to caster/target where applicable
  const {
    targetMessage,
    targetSfx,
    resistLowerTrait,
    creatureSummoned,
    extraAttackTrait,
    doesAttack,
    doesHeal,
    doesOvertime,
    noHostileTarget,
    bonusAgro,
    canBeResisted,
    range,
    fizzledBy,
  } = spellData.spellMeta;

  if (target && fizzledBy && fizzledBy.length > 0) {
    if (
      fizzledBy.some((effectToFizzleOn) => hasEffect(target, effectToFizzleOn))
    ) {
      if (caster) {
        messageSendSimple(
          caster,
          `Your ${spell} spell fizzles on that creature!`,
        );
      }

      return;
    }
  }

  // buff spells can't be cast on hostiles
  if (
    caster &&
    target &&
    noHostileTarget &&
    targetCheckForHostility(caster, target) &&
    !isPlayer(target)
  ) {
    messageSendSimple(
      caster,
      'You cannot target that creature with this spell!',
    );
    return;
  }

  // spell can fail sometimes, usually this only happens when doing a melee attack w/ weapon that casts spells
  const chance = override.chance || 100;
  if (!rollInOneHundred(chance)) return;

  // a weapon strike always sets a chance, even a guaranteed one, and is not a cast
  if (caster && override.chance === undefined) {
    // the first target of a cast starts the cooldown, which must not stop the rest
    const isFirstTarget = !originalArgs?.targetNumber;
    if (isFirstTarget && !spellCanCast(caster, spell)) {
      messageSendSimple(caster, 'That spell is still cooling down!');
      return;
    }

    spellSkillGain(caster, spellData);
    spellCooldownSet(caster, spell, spellData);
  }

  // always apply agro
  if (bonusAgro && caster && target) {
    agroAdd(caster, target, bonusAgro);
  }

  // try to resist the spell
  if (caster && target && canBeResisted) {
    const casterRoll =
      oneToStat(caster, castStat(caster)) +
      (resistLowerTrait ? traitLevelValue(caster, resistLowerTrait) : 0);
    const targetRoll =
      oneToStat(target, Stat.WIL) + getStat(target, Stat.SavingThrow);

    if (targetRoll > casterRoll) {
      messageSendSimple(caster, `${target.name} resisted your spell!`);
      return;
    }
  }

  // send a message to the target
  if (target && targetMessage) {
    messageSendLogToPlayer(target, {
      message: targetMessage,
      sfx: targetSfx as SoundEffect,
    });
  }

  // try to add a buff effect if needed
  if (doesOvertime && target) {
    const spellEffInfo = spellRef.getOverrideEffectInfo(
      caster,
      target,
      spellData,
      override,
    );

    if (
      caster &&
      noHostileTarget &&
      spellEffInfo.effect?.duration &&
      spellEffInfo.effect.duration !== -1
    ) {
      spellEffInfo.effect.duration = Math.floor(
        spellEffInfo.effect.duration *
          (1 + traitLevelValue(caster, 'EffectiveSupporter')),
      );
    }

    effectAdd(target, caster ?? 'somebody', spell, spellEffInfo);
  }

  // try to summon creatures if possible
  if ((creatureSummoned?.length ?? 0) > 0 && target) {
    const spellEffInfo = spellRef.getOverrideEffectInfo(
      caster,
      caster,
      spellData,
      override,
    );
    const ffEffectData: IStatusEffectData = cloneDeep(
      effectGet(spell, `FF:${caster?.name}:${spellData.spellName}`)!,
    );
    ffEffectData.effect.duration = spellEffInfo.effect?.duration ?? 10;
    ffEffectData.effect.extra.potency =
      spellEffInfo.effect?.extra?.potency ?? 10;
    ffEffectData.effect.extra.effectIcon = ffEffectData.tooltip.icon;
    ffEffectData.effect.extra.summonCreatures = spellData.spellMeta
      .creatureSummoned ?? ['Mage Summon Deer'];

    effectAdd(target, caster ?? 'somebody', 'FindFamiliar', ffEffectData);
  }

  // cast the spell however many number of times
  let numCasts = 1;
  if (caster && extraAttackTrait) {
    numCasts += traitLevelValue(caster, extraAttackTrait);
  }

  for (let i = 0; i < numCasts; i++) {
    const potency =
      override.potency || spellPotencyGet(caster, target, spellData);
    const spellRange = override.range ?? range ?? 0;
    const duration = override.duration || 0;

    if (target && doesAttack) {
      combatMagicalAttack(game, caster, target, {
        atkMsg: spellData.spellMeta.casterAttackMessage || '',
        defMsg: spellData.spellMeta.targetAttackMessage || '',
        sfx: i === 0 ? SoundEffect.CombatHitSpell : undefined,
        damage: potency,
        damageClass:
          override.damageClass || spellData.damageClass || DamageClass.Energy,
        spellData,
      });
    }

    if (target && doesHeal) {
      combatMagicalAttack(game, caster, target, {
        atkMsg: spellData.spellMeta.casterAttackMessage || '',
        defMsg: spellData.spellMeta.targetAttackMessage || '',
        sfx: i === 0 ? SoundEffect.SpellHeal : undefined,
        damage: -potency,
        damageClass:
          override.damageClass || spellData.damageClass || DamageClass.Heal,
        spellData,
      });
    }

    spellRef.cast(caster, target, {
      potency,
      range: spellRange,
      duration,
      callbacks,
      spellData,
      originalArgs,
      ...(targetsPosition || {}),
    });
  }

  if (caster) {
    spellArcaneHungerHandle(caster, spellData);
  }
}
