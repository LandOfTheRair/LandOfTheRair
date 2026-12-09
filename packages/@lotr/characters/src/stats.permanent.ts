import { settingGetMaxStats } from '@lotr/content';
import type { ICharacter } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { cleanNumber } from '@lotr/shared';
import { characterStatTotalsCalculate } from './stattotals';

// gain a permanent stat (from a bottle, or some other source)
export function characterPermanentStatGain(
  character: ICharacter,
  stat: Stat,
  value = 1,
): boolean {
  const cleanValue = cleanNumber(value, 0);

  // hp/mp always go up with no limit
  if (stat === Stat.HP || stat === Stat.MP) {
    character.stats[stat] = (character.stats[stat] ?? 1) + cleanValue;
    return true;
  }

  const curStat = character.stats[stat] ?? 1;

  const hardBaseCap = settingGetMaxStats();

  // cannot exceed the hard cap
  if (curStat + cleanValue > hardBaseCap) return false;

  // but if we're under it, we boost
  character.stats[stat] = (character.stats[stat] ?? 1) + cleanValue;

  // recalculate stats
  characterStatTotalsCalculate(character);

  return true;
}
