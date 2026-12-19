import { calculateSkillXPRequiredForLevel } from '@lotr/exp';
import { beforeEach, expect, it, vi } from 'vitest';
import { characterRoll } from './creation';

const makeCharSelect = () => ({
  baseStats: { str: 10, dex: 10, hp: 100, gold: 100 },
  allegiances: [
    { name: 'Pirates', statMods: { str: 5, dex: -2, gold: 400 } },
    { name: 'None' },
  ],
  classes: [{ name: 'Mage', statMods: { str: -1, mp: 30 } }],
  weapons: [
    {
      name: 'Staves',
      baseSkills: { staff: 2, dagger: 0 },
      baseItems: { rightHand: 'Staff', armor: 'Tunic' },
    },
    { name: 'Nothing' },
  ],
});

const t = vi.hoisted(() => ({ charSelect: {} as unknown }));

vi.mock('@lotr/content', () => ({
  coreCharSelect: () => t.charSelect,
  itemCreate: (name: string) => ({ name }),
}));

beforeEach(() => {
  t.charSelect = makeCharSelect();
});

it('combines the base stats with the allegiance and class', () => {
  const { stats, gold } = characterRoll({
    allegiance: 'Pirates',
    baseclass: 'Mage',
    weapons: 'Staves',
  });

  expect(stats).toEqual({ str: 14, dex: 8, hp: 100, mp: 30 });
  expect(gold).toBe(500);
});

it('gives the skills and items of the chosen weapons', () => {
  const { skills, items } = characterRoll({
    allegiance: 'Pirates',
    baseclass: 'Mage',
    weapons: 'Staves',
  });

  expect(skills).toEqual({
    staff: calculateSkillXPRequiredForLevel(2),
    dagger: calculateSkillXPRequiredForLevel(0),
  });
  expect(items).toEqual({
    rightHand: { name: 'Staff' },
    armor: { name: 'Tunic' },
  });
});

it('falls back to the base stats when a choice has nothing to add', () => {
  expect(
    characterRoll({
      allegiance: 'None',
      baseclass: 'Unknown',
      weapons: 'Nothing',
    }),
  ).toEqual({
    gold: 100,
    stats: { str: 10, dex: 10, hp: 100 },
    skills: {},
    items: {},
  });
});

it('leaves the content unchanged', () => {
  characterRoll({
    allegiance: 'Pirates',
    baseclass: 'Mage',
    weapons: 'Staves',
  });
  expect(t.charSelect).toEqual(makeCharSelect());
});
