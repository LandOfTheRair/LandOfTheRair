import {
  DamageClass,
  VisualEffect,
  type ICharacter,
  type IStatusEffect,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { Effect } from '../../../../../models';
import { messageSendLogToRadius, messageSendVFXToRadius } from '@lotr/messages';
import { targetGetPossibleAOE } from '@lotr/visibility';
import { effectRemove } from '@lotr/effects-engine';
import { combatMagicalAttack } from '@lotr/core';

export class FrostfireMist extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {
    this.sendVFX(effect);

    const center = effect.effectInfo.center;
    if (center) {
      messageSendLogToRadius(center, 5, {
        message: 'You smell a warm mist form nearby!',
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
        combatMagicalAttack(this.game, char, target, {
          atkMsg: 'You envelop %0 in a cold heat!',
          defMsg: 'You are overtaken by a cold heat.',
          damage: effect.effectInfo.potency,
          damageClass:
            (effect.effectInfo.currentTick ?? 0) % 2 === 0
              ? DamageClass.Fire
              : DamageClass.Ice,
        });
      });

      if (distanceFrom(char, center) > 5) {
        effectRemove(char, effect);
        this.sendMessage(char, { message: 'Your warm mist dissipates!' });
        return;
      }
    }
  }

  private sendVFX(effect: IStatusEffect) {
    const { center } = effect.effectInfo;
    if (!center) return;

    messageSendVFXToRadius(center, 7, {
      vfx: VisualEffect.GrayMistFull,
      vfxTiles: this.game.messageHelper.getVFXTilesForTile(center, 2),
      vfxTimeout: 6000,
    });
  }
}
