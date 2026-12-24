import { isString } from 'lodash';
import { LootTable } from 'lootastic';

import type { Rollable } from '@lotr/interfaces';

function rngLootApplyBonus(dropTable: any[], bonus = 0): Rollable[] | string[] {
  return dropTable.map((dt) => {
    if (isString(dt)) return dt;

    if (dt.noLuckBonus) return dt;

    const ref = { ...dt };

    if (ref.maxChance) {
      ref.chance = Math.min(dt.maxChance, dt.chance + bonus);
    } else {
      ref.chance += bonus;
    }

    return ref;
  });
}

// choose items to drop with replacing, aka, pick from the same pool each time (no removals)
export function rngLootChooseWithReplacement(
  choices: Rollable[] | string[],
  number = 1,
  bonus = 0,
) {
  if (choices.length === 0) return [];
  const table = new LootTable(rngLootApplyBonus(choices, bonus));
  return table.chooseWithReplacement(number);
}

// choose items to drop without replacing, aka, keep taking from the pool
export function rngLootChooseWithoutReplacement(
  choices: Rollable[] | string[],
  number = 1,
  bonus = 0,
) {
  if (choices.length === 0) return [];
  const withBonus = rngLootApplyBonus(choices, bonus);

  // the table throws when asked for more than it can pick, and bad luck can take a chance to 0
  const pickable = withBonus.filter((c) => isString(c) || c.chance > 0);
  const table = new LootTable(withBonus);
  return table.chooseWithoutReplacement(Math.min(number, pickable.length));
}

// try to drop each item in the loot table
export function rngLootTryEachItem(choices: Rollable[] | string[], bonus = 0) {
  if (choices.length === 0) return [];
  const table = new LootTable(rngLootApplyBonus(choices, bonus));
  return table.tryToDropEachItem(0);
}
