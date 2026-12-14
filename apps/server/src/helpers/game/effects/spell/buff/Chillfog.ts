import { getEffect, hasEffect } from '@lotr/effects';
import {
  VisualEffect,
  type ICharacter,
  type IStatusEffect,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { Effect } from '../../../../../models';
import { messageSendLogToRadius, messageSendVFXToRadius } from '@lotr/messages';
import { targetGetPossibleAOE } from '@lotr/visibility';
import { effectAdd, effectRemove } from '@lotr/effects-engine';
import { worldVFXTilesGet } from '@lotr/core';

export class Chillfog extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {
    this.sendVFX(effect);

    const center = effect.effectInfo.center;
    if (center) {
      messageSendLogToRadius(center, 5, {
        message: 'You feel a bone-chilling cold fog!',
      });
    }
  }

  public override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    if ((effect.effectInfo.currentTick ?? 0) % 5 === 0) {
      this.sendVFX(effect);
    }

    const center = effect.effectInfo.center;
    if (center) {
      targetGetPossibleAOE(char, center, 2, 8).forEach((target) => {
        const existingEffect = getEffect(target, 'BuildupChill');
        if (existingEffect) {
          existingEffect.effectInfo.buildUpCurrent ??= 0;
          existingEffect.effectInfo.buildUpCurrent += 5;
        } else {
          effectAdd(target, char, 'BuildupChill', {
            effect: {
              extra: {
                buildUpDecay: 3,
                buildUpCurrent: 25,
                buildUpMax: 200 + target.level * 5,
              },
            },
          });
        }

        if (!hasEffect(target, 'Brainchill')) {
          effectAdd(target, char, 'Brainchill', {
            effect: {
              extra: {
                potency: effect.effectInfo.potency,
              },
            },
          });
        }
      });

      if (distanceFrom(char, center) > 5) {
        effectRemove(char, effect);
        this.sendMessage(char, {
          message: 'Your bone-chilling fog dissipates!',
        });
        return;
      }
    }
  }

  private sendVFX(effect: IStatusEffect) {
    const { center } = effect.effectInfo;
    if (!center) return;

    messageSendVFXToRadius(center, 7, {
      vfx: VisualEffect.BlueMistFull,
      vfxTiles: worldVFXTilesGet(center, 2),
      vfxTimeout: 6000,
    });
  }
}
