import { getSkillLevel } from '@lotr/characters';
import { worldMapStateGetForCharacter } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Skill, Stat } from '@lotr/interfaces';
import { sampleSize } from 'lodash';
import { Song } from './Song';
import { effectAdd } from '@lotr/effects-engine';

export class WistfulFugueSong extends Song {
  public override create(char: ICharacter, effect: IStatusEffect) {
    effect.effectInfo.potency = Math.floor(
      Math.max(1, getSkillLevel(char, Skill.Thievery) / 6),
    );

    this.sendMessage(char, { message: 'You begin singing a wistful fugue!' });
  }

  override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    if ((effect.effectInfo.currentTick ?? 0) % 5 === 0) {
      sampleSize(
        worldMapStateGetForCharacter(char)?.getAllHostilesWithoutVisibilityTo(
          char,
          4,
        ),
        12,
      ).forEach((enemy) => {
        if (!hasEffect(enemy, 'TargetSong')) {
          this.sendMessage(enemy, {
            message: 'You are hit with a wistful fugue!',
          });
        }

        effectAdd(enemy, char, 'TargetSong', {
          effect: {
            duration: 10,
            extra: {
              hideTicks: true,
              effectIcon: 'music-spell',
              tooltipName: 'Song',
              tooltipColor: '#00f',
              tooltip: `-${effect.effectInfo.potency} DEX/AGI/WIL`,
              statChanges: {
                [Stat.DEX]: -effect.effectInfo.potency,
                [Stat.AGI]: -effect.effectInfo.potency,
                [Stat.WIL]: -effect.effectInfo.potency,
              },
            },
          },
        });
      });
    }
  }
}
