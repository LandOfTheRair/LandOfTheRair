import { traitLevelValue } from '@lotr/content';
import type { ICharacter } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import { random } from 'lodash';
import { getStat } from './stats';

export function oneToStat(char: ICharacter, stat: Stat): number {
  return random(1, getStat(char, stat));
}

export function oneToLUK(char: ICharacter): number {
  return oneToStat(char, Stat.LUK);
}

// shorthand to roll a trait
export function rollTraitValue(char: ICharacter, trait: string): boolean {
  const levelValue = traitLevelValue(char, trait);
  if (levelValue <= 0) return false;
  if (levelValue >= 100) return true;

  return rollInOneHundred(levelValue);
}
