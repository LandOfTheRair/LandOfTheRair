import {
  movementMoveRandomly,
  movementMoveTowards,
  combatPhysicalAttack,
} from '@lotr/core';
import {
  characterStatTotalsCalculate,
  getStat,
  heal,
  isPlayer,
  mana,
  manaDamage,
} from '@lotr/characters';
import { traitLevel, traitLevelValue } from '@lotr/content';
import type {
  DamageArgs,
  ICharacter,
  INPC,
  IStatusEffect,
} from '@lotr/interfaces';
import { DamageClass, SoundEffect, Stat } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { sample } from 'lodash';
import { Effect } from '../../../effect';
import { messageSendLogToRadius } from '@lotr/messages';
import { targetGetPossibleInViewRange } from '@lotr/visibility';

export class Berserk extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {
    effect.effectInfo.currentBerserkTier = 1;
    effect.effectInfo.currentBerserkApplications = 1;
    this.sendBerserkTierMessage(char, effect.effectInfo.currentBerserkTier);
  }

  public override outgoing(
    effect: IStatusEffect,
    char: ICharacter,
    target: ICharacter,
    args: DamageArgs,
  ) {
    if (args.damage <= 0) return;

    const rageGeneratedBoost = traitLevelValue(char, 'EnragingStrikes');
    mana(char, rageGeneratedBoost);
  }

  public override incoming(
    effect: IStatusEffect,
    char: ICharacter,
    attacker: ICharacter | undefined,
    damageArgs: DamageArgs,
    currentDamage: number,
  ): number {
    if (currentDamage < 0) return currentDamage;

    if (
      damageArgs.damageClass !== DamageClass.Physical &&
      rollInOneHundred(traitLevelValue(char, 'MagicalVortex'))
    ) {
      heal(char, currentDamage);

      this.sendMessage(char, {
        message: `Yummy magics!`,
      });

      return 0;
    }

    return currentDamage;
  }

  public override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    effect.effectInfo.currentBerserkTier ??= 0;
    effect.effectInfo.ticksWithoutBerserking ??= 0;
    effect.effectInfo.ticksWithoutBerserking += 1;

    if (
      effect.effectInfo.ticksWithoutBerserking >= 30 &&
      effect.effectInfo.currentBerserkTier > 1
    ) {
      effect.effectInfo.ticksWithoutBerserking = 0;
      effect.effectInfo.currentBerserkTier -= 1;
      effect.effectInfo.currentBerserkApplications = 0;

      this.sendBerserkTierMessage(char, effect.effectInfo.currentBerserkTier);
      this.updateStats(char, effect);
    }

    let targetUUID = char.lastTargetUUID;
    if (!targetUUID) {
      const target = this.acquireHeadToSmash(char);

      if (target) {
        targetUUID = target.uuid;
      }

      if (!targetUUID) {
        this.tickSearchForAnotherHeadToSmash(char, effect);
        return;
      }
    }

    const dodgeResults: boolean[] = [];

    if (targetUUID) {
      const target = this.acquireHeadToSmash(char, targetUUID);

      if (!target) {
        char.lastTargetUUID = '';
        this.tickSearchForAnotherHeadToSmash(char, effect);
        return;
      }

      movementMoveTowards(this.game, char, target);

      const numAttacks = this.berserkTierNumAttacks(
        effect.effectInfo.currentBerserkTier ?? 1,
      );

      for (let i = 0; i < numAttacks; i++) {
        const ret = combatPhysicalAttack(this.game, char, target, {
          numAttacks,
          attackNum: i,
        });

        dodgeResults.push(ret.dodge ?? false);
      }

      const thunderingStrikeChance = traitLevelValue(char, 'ThunderingStrike');

      if (rollInOneHundred(thunderingStrikeChance)) {
        const bonusTarget = this.validBerserkTargets(char).filter(
          (c) => c.uuid !== target.uuid,
        )[0];
        if (bonusTarget) {
          this.sendMessage(char, {
            message: `A thundering strike hits ${bonusTarget.name}!`,
          });

          combatPhysicalAttack(this.game, char, bonusTarget, {
            attackRange: 2,
          });
        }
      }
    }

    char.lastTargetUUID = targetUUID;

    if (dodgeResults.every(Boolean)) {
      char.lastTargetUUID = '';
    }
  }

  public override recast(effect: IStatusEffect, char: ICharacter) {
    effect.effectInfo.ticksWithoutBerserking = 0;
    effect.effectInfo.currentBerserkTier ??= 1;
    effect.effectInfo.currentBerserkApplications ??= 1;

    effect.effectInfo.currentBerserkApplications += 1;

    // boost tier if possible
    if (
      effect.effectInfo.currentBerserkApplications >= 5 &&
      effect.effectInfo.currentBerserkTier < this.maxBerserkTier(char)
    ) {
      effect.effectInfo.currentBerserkApplications = 0;
      effect.effectInfo.currentBerserkTier += 1;
      this.sendBerserkTierMessage(char, effect.effectInfo.currentBerserkTier);
      this.updateStats(char, effect);
    }

    // increase time left based on tier
    const ticksLeft = Math.floor((effect.endsAt - Date.now()) / 1000);
    const newTicksLeft = Math.min(
      this.maxDuration(effect.effectInfo.currentBerserkTier),
      ticksLeft + 30,
    );

    effect.endsAt = Date.now() + newTicksLeft * 1000;
  }

  public override downcast(effect: IStatusEffect, char: ICharacter) {
    effect.effectInfo.currentBerserkTier = 1;
    this.updateStats(char, effect);

    this.sendMessage(char, {
      message: `You de-escalate your trance!`,
    });

    const ticksLeft = Math.floor((effect.endsAt - Date.now()) / 1000);
    const newTicksLeft = ticksLeft - 180;

    effect.endsAt = Date.now() + newTicksLeft * 1000;

    if (Date.now() >= effect.endsAt) {
      this.unapply(char, effect);
      this.sendMessage(char, {
        message: `You break out of your trance!`,
      });
    }
  }

  // reusable actions
  private validBerserkTargets(
    char: ICharacter,
    targetString = '',
  ): ICharacter[] {
    return targetGetPossibleInViewRange(char, targetString).filter((target) => {
      if (target === char) return false;
      if (isPlayer(target)) return false;
      if ((target as INPC).owner && isPlayer((target as INPC).owner!)) {
        return false;
      }

      return true;
    });
  }

  private acquireHeadToSmash(
    char: ICharacter,
    targetUUID = '',
  ): ICharacter | undefined {
    return sample(this.validBerserkTargets(char, targetUUID));
  }

  private tickSearchForAnotherHeadToSmash(
    char: ICharacter,
    effect: IStatusEffect,
  ): void {
    if ((effect.effectInfo.currentTick ?? 0) % 5 !== 0) return;
    if ((effect.effectInfo.currentBerserkTier ?? 0) < 2) return;

    this.searchForAnotherHeadToSmash(char, effect);
  }

  private searchForAnotherHeadToSmash(char: ICharacter, effect: IStatusEffect) {
    this.sendMessage(char, {
      message: 'You search for another head to smash!',
    });
    movementMoveRandomly(this.game, char, 3);
    manaDamage(char, 3);
  }

  // tier actions
  private updateStats(char: ICharacter, effect: IStatusEffect) {
    const stats = this.berserkTierStats(
      effect.effectInfo.currentBerserkTier ?? 1,
      char,
    );

    effect.effectInfo.statChanges = stats;

    characterStatTotalsCalculate(char);

    this.updateDescription(effect);
  }

  private updateDescription(effect: IStatusEffect) {
    const statBoosts = [
      effect.effectInfo.statChanges?.[Stat.HP]
        ? `+${effect.effectInfo.statChanges[Stat.HP]} HP`
        : null,
      effect.effectInfo.statChanges?.[Stat.HPRegen]
        ? `+${effect.effectInfo.statChanges[Stat.HPRegen]} HP Regen`
        : null,
      effect.effectInfo.statChanges?.[Stat.MP]
        ? `+${effect.effectInfo.statChanges[Stat.MP]} Rage`
        : null,
      effect.effectInfo.statChanges?.[Stat.STR]
        ? `+${effect.effectInfo.statChanges[Stat.STR]} STR`
        : null,
      effect.effectInfo.statChanges?.[Stat.Offense]
        ? `+${effect.effectInfo.statChanges[Stat.Offense]} Offense`
        : null,
      effect.effectInfo.statChanges?.[Stat.WeaponDamageRolls]
        ? `+${effect.effectInfo.statChanges[Stat.WeaponDamageRolls]} Weapon Damage Rolls`
        : null,
      effect.effectInfo.statChanges?.[Stat.PhysicalReflect]
        ? `+${effect.effectInfo.statChanges[Stat.PhysicalReflect]} Physical Reflect`
        : null,
      effect.effectInfo.statChanges?.[Stat.PhysicalBoostPercent]
        ? `+${effect.effectInfo.statChanges[Stat.PhysicalBoostPercent]}% Physical Boost`
        : null,
    ]
      .filter(Boolean)
      .join(', ');

    effect.effectInfo.tooltip = `${this.berserkTierShortname(effect.effectInfo.currentBerserkTier ?? 1)}. ${statBoosts}`;
  }

  private sendBerserkTierMessage(char: ICharacter, tier: number) {
    this.sendMessage(char, {
      message: this.berserkTierMessage(tier),
      sfx: SoundEffect.SpellSpecialBerserk,
    });

    messageSendLogToRadius(char, 8, {
      message: 'Aaaaayyyyyyeeeeeearghhhhhhhh!',
      from: char.name,
    });
  }

  // tier math
  private berserkTierNumAttacks(tier: number): number {
    if (tier === 5) return 5;
    if (tier === 4) return 4;
    if (tier === 3) return 3;
    if (tier === 2) return 2;
    return 1;
  }

  private berserkTierStats(
    tier: number,
    character: ICharacter,
  ): Partial<Record<Stat, number>> {
    const stats = {
      [Stat.HP]: 0,
      [Stat.MP]: 0,
      [Stat.HPRegen]: 0,
      [Stat.STR]: 0,
      [Stat.Offense]: 0,
      [Stat.WeaponDamageRolls]: 0,
      [Stat.PhysicalReflect]: 0,
      [Stat.PhysicalBoostPercent]: 0,
    };

    const charDefense = getStat(character, Stat.Defense);

    if (tier >= 2) {
      stats[Stat.HP] += 25 * character.level;
      stats[Stat.MP] += traitLevelValue(character, 'PooledBerserk');
      stats[Stat.HPRegen] += traitLevelValue(character, 'RegenerativeBerserk');
    }

    if (tier >= 3) {
      stats[Stat.STR] += 0.2 * character.level;
      stats[Stat.Offense] +=
        traitLevelValue(character, 'OffensiveDefense') * charDefense;
    }

    if (tier >= 4) {
      stats[Stat.Offense] += 0.5 * character.level;
      stats[Stat.PhysicalReflect] = traitLevelValue(character, 'MirrorSkin');

      if (traitLevelValue(character, 'DamagingDefense')) {
        stats[Stat.PhysicalBoostPercent] = charDefense;
      }
    }

    if (tier >= 5) {
      stats[Stat.WeaponDamageRolls] += 0.2 * character.level;
    }

    Object.keys(stats).forEach((stat) => {
      stats[stat as keyof typeof stats] = Math.floor(
        stats[stat as keyof typeof stats] ?? 0,
      );
    });

    return stats;
  }

  private berserkTierShortname(tier: number): string {
    if (tier === 5) return 'Rabid';
    if (tier === 4) return 'Frenzied';
    if (tier === 3) return 'Feral';
    if (tier === 2) return 'Unruly';
    return 'Twitchy';
  }

  private berserkTierMessage(tier: number): string {
    if (tier === 5) return "You're a rabid beast!";
    if (tier === 4) return "You're frenzying out of control!";
    if (tier === 3) return "You're filled with a feral rage!";
    if (tier === 2) return "You're feeling unruly!";
    return "You're twitchy!";
  }

  private maxDuration(berserkTier: number): number {
    return 300 + berserkTier * 300;
  }

  private maxBerserkTier(char: ICharacter): number {
    if (traitLevel(char, 'Berserk:Rabid')) return 5;
    if (traitLevel(char, 'Berserk:Frenzied')) return 4;
    if (traitLevel(char, 'Berserk:Feral')) return 3;
    if (traitLevel(char, 'Berserk:Unruly')) return 2;
    return 1;
  }
}
