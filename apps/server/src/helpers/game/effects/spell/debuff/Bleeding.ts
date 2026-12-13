import { worldGetMapAndState, combatMagicalAttack } from '@lotr/core';
import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { DamageClass } from '@lotr/interfaces';
import { Effect } from '../../../../../models';

export class Bleeding extends Effect {
  override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    let caster: ICharacter | undefined;
    if (effect.sourceUUID) {
      const mapState = worldGetMapAndState(char.map)?.state;
      caster = mapState?.getCharacterByUUID(effect.sourceUUID) ?? undefined;
    }

    combatMagicalAttack(this.game, caster, char, {
      damage: effect.effectInfo.potency,
      damageClass: DamageClass.Physical,
      defMsg: 'You are bleeding!',
    });
  }
}
