import { get, random } from 'lodash';

import { isHoliday, settingGameGet, itemCreate } from '@lotr/content';
import type { INPC, ISimpleItem, Rollable } from '@lotr/interfaces';
import { Allegiance, ItemSlot } from '@lotr/interfaces';
import { rollTraitValue } from '@lotr/characters';
import {
  rngLootChooseWithReplacement,
  rngLootChooseWithoutReplacement,
  rngLootTryEachItem,
} from '@lotr/rng';
import {
  worldEventIsActive,
  worldGetMapAndState,
  worldMapIsDungeon,
} from '@lotr/world';

// filter out things that can't actually drop. basically, just holiday stuff
function lootDropTableFilter(dropTable: Rollable[]) {
  return dropTable.filter((item) =>
    item.requireHoliday ? isHoliday(item.requireHoliday) : true,
  );
}

// depending on the npc, they may boost their drop rates
function lootNPCBonusMultiplier(npc: INPC): number {
  const { eliteLootMult, normalLootMult } = settingGameGet('npcgen');
  if ((npc.name ?? '').includes('elite')) return eliteLootMult ?? 2;
  return normalLootMult ?? 2;
}

export function lootNPCGet(npc: INPC, bonus = 0): ISimpleItem[] {
  const map = worldGetMapAndState(npc.map)?.map;
  if (!map) return [];

  const { mapDroptables, regionDroptables } = map;

  // npcs can give bonuses in certain circumstances
  const npcBonus = lootNPCBonusMultiplier(npc);
  bonus *= npcBonus;

  const isNaturalResource = npc.allegiance === Allegiance.NaturalResource;

  const rolledResults: any[] = [];

  // get region drops
  if (!isNaturalResource && regionDroptables.drops?.length > 0) {
    rolledResults.push(
      ...rngLootTryEachItem(lootDropTableFilter(regionDroptables.drops), bonus),
    );
  }

  // get map drops
  if (!isNaturalResource && mapDroptables.drops?.length > 0) {
    rolledResults.push(
      ...rngLootTryEachItem(lootDropTableFilter(mapDroptables.drops), bonus),
    );
  }

  // get npc drops
  if ((npc.drops?.length ?? 0) > 0) {
    rolledResults.push(
      ...rngLootTryEachItem(lootDropTableFilter(npc.drops ?? []), bonus),
    );

    // non-dungeon resources get a harvest moon bonus of a double roll
    if (
      isNaturalResource &&
      worldEventIsActive('Harvest Moon') &&
      !worldMapIsDungeon(npc.map)
    ) {
      rolledResults.push(
        ...rngLootTryEachItem(lootDropTableFilter(npc.drops ?? []), bonus),
      );
    }
  }

  // check what they're guaranteed to drop
  if ((npc.copyDrops?.length ?? 0) > 0) {
    // make a rollable object out of copyDrops
    const drops = (npc.copyDrops ?? [])
      .map(({ result, chance }) => {
        // hands are always dropped...
        if (result.includes('Hand')) return;

        // grab the item if it exists
        const item = get(npc.items, result);
        if (!item) return null;

        return { result: item.name, chance };
      })
      .filter(Boolean);

    // roll the drops if we have any
    if (drops.length > 0) {
      rolledResults.push(
        ...rngLootTryEachItem(lootDropTableFilter(drops as Rollable[]), bonus),
      );
    }
  }

  // check npc drop pools
  // drop pools are special because you always get X of Y items guaranteed
  // not everything is randomly dropped
  if (npc.dropPool) {
    const { items, choose, replace } = npc.dropPool;
    const filtered = lootDropTableFilter(items);
    const numChoices = random(choose.min, choose.max);

    // one table for every pick, so a pool without replacement can't pick the same entry twice
    if (numChoices > 0 && replace) {
      rolledResults.push(
        ...rngLootChooseWithReplacement(filtered, numChoices, bonus),
      );
    } else if (numChoices > 0) {
      rolledResults.push(
        ...rngLootChooseWithoutReplacement(filtered, numChoices, bonus),
      );
    }
  }

  // roll all of the items
  const rolledItems: ISimpleItem[] = rolledResults.map((x) => itemCreate(x));

  // we always drop the hands - the golden rule (except greens)
  if (!rollTraitValue(npc, 'DeathGrip')) {
    if (npc.items.equipment[ItemSlot.RightHand]) {
      rolledItems.push(npc.items.equipment[ItemSlot.RightHand] as ISimpleItem);
    }
    if (npc.items.equipment[ItemSlot.LeftHand]) {
      rolledItems.push(npc.items.equipment[ItemSlot.LeftHand] as ISimpleItem);
    }
  }

  return rolledItems;
}
