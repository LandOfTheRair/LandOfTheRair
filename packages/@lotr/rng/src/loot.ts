import { isString } from 'lodash';
import { LootTable } from 'lootastic';

import type { Rollable } from '@lotr/interfaces';

// undefined when bad luck leaves no chance at all
function rngLootChoiceWithBonus(dt: Rollable, bonus: number) {
  // 0 or less always drops, and adding luck would make it a roll
  if (dt.noLuckBonus || dt.chance <= 0) return dt;

  const chance = dt.chance + bonus;
  if (chance <= 0) return undefined;

  return {
    ...dt,
    chance: dt.maxChance ? Math.min(dt.maxChance, chance) : chance,
  };
}

function rngLootApplyBonus(dropTable: Array<Rollable | string>, bonus = 0) {
  return dropTable
    .map((dt) => (isString(dt) ? dt : rngLootChoiceWithBonus(dt, bonus)))
    .filter((dt) => dt !== undefined) as Rollable[] | string[];
}

// choose items to drop with replacing, aka, pick from the same pool each time (no removals)
export function rngLootChooseWithReplacement(
  choices: Rollable[] | string[],
  number = 1,
  bonus = 0,
) {
  const withBonus = rngLootApplyBonus(choices, bonus);
  if (withBonus.length === 0) return [];
  return new LootTable(withBonus).chooseWithReplacement(number);
}

// choose items to drop without replacing, aka, keep taking from the pool
export function rngLootChooseWithoutReplacement(
  choices: Rollable[] | string[],
  number = 1,
  bonus = 0,
) {
  const withBonus = rngLootApplyBonus(choices, bonus);
  if (withBonus.length === 0) return [];

  // the table throws when asked for more than it can pick
  const pickable = withBonus.filter((c) => isString(c) || c.chance > 0);
  const table = new LootTable(withBonus);
  return table.chooseWithoutReplacement(Math.min(number, pickable.length));
}

// try to drop each item in the loot table
export function rngLootTryEachItem(choices: Rollable[] | string[], bonus = 0) {
  const withBonus = rngLootApplyBonus(choices, bonus);
  if (withBonus.length === 0) return [];
  return new LootTable(withBonus).tryToDropEachItem(0);
}
