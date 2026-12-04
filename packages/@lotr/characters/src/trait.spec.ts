import type { IPlayer } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import { traitRunesLearnedOnly } from './trait';

describe('traitRunesLearnedOnly', () => {
  const player = { learnedRunes: ['Rune A', 'Rune B'] } as unknown as IPlayer;

  it('keeps learned runes in their slots', () => {
    expect(traitRunesLearnedOnly(player, ['Rune A', null!, 'Rune B'])).toEqual([
      'Rune A',
      null,
      'Rune B',
    ]);
  });

  it('empties unlearned rune slots without shifting the others', () => {
    expect(
      traitRunesLearnedOnly(player, ['Rune X', 'Rune A', '', 'Rune B']),
    ).toEqual([null, 'Rune A', null, 'Rune B']);
  });
});
