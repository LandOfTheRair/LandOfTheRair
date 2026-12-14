import { getEffect } from '@lotr/effects';
import {
  VisualEffect,
  type ICharacter,
  type IStatusEffect,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { Effect } from '../../../../../models';
import { messageSendLogToRadius, messageSendVFXToRadius } from '@lotr/messages';
import { targetGetPossibleFriendlyAOE } from '@lotr/visibility';
import { effectAdd, effectRemove } from '@lotr/effects-engine';
import { worldVFXTilesGet } from '@lotr/core';

export class ExcogitativeAura extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {
    this.sendVFX(effect);

    const center = effect.effectInfo.center;
    if (center) {
      messageSendLogToRadius(center, 5, {
        message: 'You see powerful light envelop the area near you!',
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
      targetGetPossibleFriendlyAOE(char, center, 2).forEach((target) => {
        const gotEffect = getEffect(target, 'Excogitation');
        if (!gotEffect) {
          effectAdd(target, char, 'Excogitation', {
            effect: {
              extra: {
                potency: effect.effectInfo.potency,
              },
            },
          });
        } else {
          gotEffect.endsAt = Date.now() + 10_000;
        }
      });

      if (distanceFrom(char, center) > 5) {
        effectRemove(char, effect);
        this.sendMessage(char, { message: 'Your powerful light dissipates!' });
        return;
      }
    }
  }

  private sendVFX(effect: IStatusEffect) {
    const { center } = effect.effectInfo;
    if (!center) return;

    messageSendVFXToRadius(center, 7, {
      vfx: VisualEffect.HolyMistFull,
      vfxTiles: worldVFXTilesGet(center, 2),
      vfxTimeout: 6000,
    });
  }
}
