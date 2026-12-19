import { worldMapStateGetForCharacter } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { sampleSize } from 'lodash';
import { Song } from './Song';
import { effectAdd } from '@lotr/effects-engine';

export class AriaOfRefugeSong extends Song {
  public override create(char: ICharacter, effect: IStatusEffect) {
    effect.effectInfo.statChanges = {
      [Stat.PhysicalResist]: effect.effectInfo.potency,
      [Stat.MagicalResist]: effect.effectInfo.potency,
    };

    this.sendMessage(char, { message: 'You begin singing an aria of refuge!' });
  }

  override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    if ((effect.effectInfo.currentTick ?? 0) % 5 === 0) {
      sampleSize(
        worldMapStateGetForCharacter(char)?.getAllAlliesInRange(char, 4),
        12,
      ).forEach((ally) => {
        if (char === ally) return;

        if (!hasEffect(ally, 'TargetSong')) {
          this.sendMessage(ally, { message: 'You hear an aria of refuge!' });
        }

        effectAdd(ally, char, 'TargetSong', {
          effect: {
            duration: 10,
            extra: {
              hideTicks: true,
              effectIcon: 'music-spell',
              tooltipName: 'Song',
              tooltipColor: '#aa0',
              tooltip: `+${effect.effectInfo.potency} Physical/Magical Resist`,
              statChanges: {
                [Stat.PhysicalResist]: effect.effectInfo.potency,
                [Stat.MagicalResist]: effect.effectInfo.potency,
              },
            },
          },
        });
      });
    }
  }
}
