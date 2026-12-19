import { effectAdd } from '@lotr/effects-engine';
import type { ICharacter, IServerGame, SpellCastArgs } from '@lotr/interfaces';
import { beforeEach, expect, it, vi } from 'vitest';
import { Cleave } from './Cleave';

const t = vi.hoisted(() => ({ bleedPercent: 0.25, rollSucceeds: true }));

vi.mock('@lotr/content', () => ({ traitLevelValue: () => t.bleedPercent }));
vi.mock('@lotr/core', () => ({}));
vi.mock('@lotr/effects-engine', () => ({ effectAdd: vi.fn() }));
vi.mock('@lotr/rng', () => ({ rollInOneHundred: () => t.rollSucceeds }));

const caster = { name: 'Caster' } as ICharacter;
const target = { name: 'Target' } as ICharacter;

const cleave = (potency: number) =>
  new Cleave({} as IServerGame).cast(caster, target, {
    potency,
  } as SpellCastArgs);

beforeEach(() => {
  vi.mocked(effectAdd).mockClear();
  t.bleedPercent = 0.25;
  t.rollSucceeds = true;
});

it('spreads the bleed total over its duration', () => {
  cleave(6000);
  expect(effectAdd).toHaveBeenCalledExactlyOnceWith(
    target,
    caster,
    'Bleeding',
    { effect: { duration: 15, extra: { potency: 100 } } },
  );
});

it('does not bleed without the trait or the roll', () => {
  t.bleedPercent = 0;
  cleave(6000);
  t.bleedPercent = 0.25;
  t.rollSucceeds = false;
  cleave(6000);
  expect(effectAdd).not.toHaveBeenCalled();
});
