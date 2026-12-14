import {
  forceSpellLearnStatus,
  getBaseStat,
  isPlayer,
  learnedState,
  recalculateLearnedSpells,
  statLosePermanent,
  characterPermanentStatGain,
  playerExpGain,
} from '@lotr/characters';
import { coreFate, settingClassConfigGet } from '@lotr/content';
import { gainCurrency } from '@lotr/currency';
import { calculateXPRequiredForLevel } from '@lotr/exp';
import type { ICharacter, IPlayer, SpellCastArgs } from '@lotr/interfaces';
import { Currency, LearnedSpell, Stat } from '@lotr/interfaces';
import { rollInOneHundred, rngLootChooseWithoutReplacement } from '@lotr/rng';
import { Spell } from '../../../../models/world/Spell';
import { effectAdd } from '@lotr/effects-engine';
import { characterRecalculateEverything } from '@lotr/equipment';
import { worldMapExpCanGain } from '@lotr/core';

export class Fate extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;
    if (!isPlayer(caster)) return;

    const player = caster as IPlayer;

    if (player.exp < calculateXPRequiredForLevel(15) || player.level < 15) {
      return this.sendMessage(player, { message: 'There was no effect.' });
    }

    const fateData = coreFate();
    const res: any = rngLootChooseWithoutReplacement(fateData.event);

    let message = res[0].message || '';
    const {
      stats,
      effect,
      allegiance,
      sex,
      xp,
      megaXp,
      currency,
      statBoost,
      learnSpell,
      unlearnSpell,
    } = res[0];

    if (sex) {
      if (sex === caster.gender) message = 'There was no effect.';
      caster.gender = sex;
    }

    if (allegiance) {
      if (allegiance === caster.allegiance) message = 'There was no effect.';
      caster.allegiance = allegiance;
    }

    if (stats) {
      Object.keys(stats || {}).forEach((statType) => {
        const base = getBaseStat(caster, statType as Stat);
        if (base + stats[statType] < 5 || base + stats[statType] > 25) {
          message = "Your chest feels like it's on fire!";
          return;
        }

        characterPermanentStatGain(
          caster,
          statType as Stat,
          stats[statType] ?? 1,
        );
      });

      characterRecalculateEverything(caster);
    }

    if (currency) {
      Object.keys(currency || {}).forEach((currencyType) => {
        gainCurrency(caster, currency[currencyType], currencyType as Currency);
      });
    }

    if (effect) {
      effectAdd(caster, 'Fate', effect.name, {
        effect: {
          duration: effect.duration,
          extra: { potency: effect.potency },
        },
      });
    }

    if (xp) {
      if (xp > 0 && (!worldMapExpCanGain(player) || player.gainingAXP)) {
        message = "You feel like you could have learned something, but didn't.";
      } else {
        let xpChange = 0;

        if (megaXp) {
          xpChange = Math.floor(player.exp * (xp / 100));
        } else {
          if (xp > 0) {
            const baseXp = calculateXPRequiredForLevel(player.level);
            const neededXp = calculateXPRequiredForLevel(player.level + 1);
            xpChange = Math.floor((neededXp - baseXp) * (xp / 100));
          } else {
            const baseXp = calculateXPRequiredForLevel(player.level);
            xpChange = Math.floor(baseXp * (xp / 100));
          }
        }

        playerExpGain(player, xpChange);
      }
    }

    if (statBoost) {
      const boostRes: any = rngLootChooseWithoutReplacement(fateData.stat);
      const { stat, divisor, goodmessage, antimessage } = boostRes[0];

      const base = getBaseStat(caster, stat as Stat);

      let good = false;
      let statBoosting = Math.floor(caster.level / divisor) * statBoost;
      if (base === 0 || rollInOneHundred(35)) {
        good = true;
      }

      message = good ? goodmessage : antimessage;

      if (stat === Stat.HP && base < 100 && !good) {
        statBoosting = 0;
        message = 'You think about it for a moment, then hesitate.';
      }

      if (good) {
        characterPermanentStatGain(caster, stat as Stat, statBoosting);
      } else {
        statLosePermanent(caster, stat as Stat, statBoosting);
      }

      characterRecalculateEverything(caster);
    }

    if (learnSpell) {
      const learnState = learnedState(caster, learnSpell);

      const noFateTraits = settingClassConfigGet<'noFateTraits'>(
        player.baseClass,
        'noFateTraits',
      );

      if (
        learnState === LearnedSpell.FromFate ||
        learnState === LearnedSpell.FromTraits ||
        (learnSpell === 'Succor' && noFateTraits.includes('Succor')) ||
        (learnSpell === 'Identify' && noFateTraits.includes('Identify'))
      ) {
        message =
          'You feel a magical energy encompass you for a moment, then it fades.';
      } else {
        forceSpellLearnStatus(caster, learnSpell, LearnedSpell.FromFate);
        recalculateLearnedSpells(player);
      }
    }

    if (unlearnSpell) {
      const learnState = learnedState(caster, unlearnSpell);
      if (learnState === LearnedSpell.FromFate) {
        forceSpellLearnStatus(caster, unlearnSpell, LearnedSpell.Unlearned);
      }
    }

    gainCurrency(caster, 1, Currency.Fate);

    this.sendMessage(caster, { message });
  }
}
