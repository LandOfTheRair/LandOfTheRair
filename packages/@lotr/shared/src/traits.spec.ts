import type { ITrait } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import { traitDescriptionForLevel } from './traits';

const trait = (desc: string, extra: Partial<ITrait> = {}): ITrait => ({
  name: 'Test',
  desc,
  icon: 'test',
  ...extra,
});

describe('traitDescriptionForLevel', () => {
  it('shows the value of traits that only give stats', () => {
    const calmMind = trait('Gain +$2$ to your mana regeneration.', {
      statsGiven: { mpregen: 2 },
    });

    expect(traitDescriptionForLevel(calmMind)).toBe(
      'Gain +2 to your mana regeneration.',
    );
  });

  it('scales the displayed value and not a fractional valuePerTier', () => {
    const wandSpecialty = trait('Spells cost -$5$% while holding a wand.', {
      valuePerTier: 0.05,
    });

    expect(traitDescriptionForLevel(wandSpecialty, 3)).toBe(
      'Spells cost -15% while holding a wand.',
    );
  });

  it('leaves numbers without markers alone', () => {
    expect(traitDescriptionForLevel(trait('A 10% chance of $5$%.'), 2)).toBe(
      'A 10% chance of 10%.',
    );
  });

  it('strips unpaired markers', () => {
    expect(traitDescriptionForLevel(trait('Cost +$20% per stack.'), 2)).toBe(
      'Cost +20% per stack.',
    );
  });
});
