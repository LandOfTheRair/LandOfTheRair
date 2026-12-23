import type { ITrait } from '@lotr/interfaces';

// $n$ in a trait description is the displayed value of one level
export function traitDescriptionForLevel(trait: ITrait, level = 1): string {
  return trait.desc
    .replace(/\$(\d+)\$/g, (_, value) => `${+value * level}`)
    .replaceAll('$', '');
}
