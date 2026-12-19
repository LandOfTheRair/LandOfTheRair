import { coreCharSelect, itemCreate } from '@lotr/content';
import { calculateSkillXPRequiredForLevel } from '@lotr/exp';
import type { ISimpleItem, ItemSlot, SkillBlock } from '@lotr/interfaces';
import { mapValues } from 'lodash';

// the starting stats, gold, skills and items for a new character
export function characterRoll({
  allegiance,
  baseclass,
  weapons,
}: {
  allegiance: string;
  baseclass: string;
  weapons: string;
}) {
  const charSelect = coreCharSelect();
  const weaponChoice = charSelect.weapons.find((x) => x.name === weapons);

  const totals = { ...charSelect.baseStats };
  [
    charSelect.allegiances.find((x) => x.name === allegiance),
    charSelect.classes.find((x) => x.name === baseclass),
  ].forEach((choice) => {
    Object.entries<number>(choice?.statMods ?? {}).forEach(([key, value]) => {
      const stat = key as keyof typeof totals;
      totals[stat] = (totals[stat] || 0) + value;
    });
  });

  const { gold, ...stats } = totals;

  return {
    gold,
    stats,
    skills: mapValues(weaponChoice?.baseSkills, (level: number) =>
      calculateSkillXPRequiredForLevel(level),
    ) as SkillBlock,
    items: mapValues(weaponChoice?.baseItems, (itemName: string) =>
      itemCreate(itemName),
    ) as Partial<Record<ItemSlot, ISimpleItem>>,
  };
}
