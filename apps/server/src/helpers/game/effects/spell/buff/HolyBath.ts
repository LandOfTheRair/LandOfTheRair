import {
  DamageClass,
  VisualEffect,
  type ICharacter,
  type IStatusEffect,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { Effect } from '../../../../../models';
import { messageSendLogToRadius, messageSendVFXToRadius } from '@lotr/messages';
import { targetGetPossibleFriendlyAOE } from '@lotr/visibility';
import { effectRemove } from '@lotr/effects-engine';
import { combatMagicalAttack } from '@lotr/core';

export class HolyBath extends Effect {
  public override create(char: ICharacter, effect: IStatusEffect) {
    this.sendVFX(effect);

    const center = effect.effectInfo.center;
    if (center) {
      messageSendLogToRadius(center, 5, {
        message: 'You see holy light bathe the area near you!',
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
        combatMagicalAttack(this.game, char, target, {
          atkMsg: 'You bathe %0 in a warm light!',
          defMsg: 'You feel a warm light heal your wounds.',
          damage: -Math.abs(effect.effectInfo.potency),
          damageClass: DamageClass.Heal,
        });
      });

      if (distanceFrom(char, center) > 5) {
        effectRemove(char, effect);
        this.sendMessage(char, { message: 'Your holy light dissipates!' });
        return;
      }
    }
  }

  private sendVFX(effect: IStatusEffect) {
    const { center } = effect.effectInfo;
    if (!center) return;

    messageSendVFXToRadius(center, 7, {
      vfx: VisualEffect.HolyMistFull,
      vfxTiles: this.game.messageHelper.getVFXTilesForTile(center, 2),
      vfxTimeout: 6000,
    });
  }
}
