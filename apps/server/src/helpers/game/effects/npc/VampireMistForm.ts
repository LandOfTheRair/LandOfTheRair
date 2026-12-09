import type { ICharacter, IStatusEffect } from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { targetGetPossibleAOE } from '@lotr/visibility';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';
import { commandRegistryGet } from '@lotr/core';

export class VampireMistForm extends Effect {
  public override apply(char: ICharacter) {
    effectAdd(char, char, 'Invulnerable');
    const summonCreatures = [
      'Summoned Vampire Bat',
      'Summoned Vampire Bat',
      'Summoned Vampire Bat',
    ];
    effectAdd(char, char, 'FindFamiliar', {
      effect: { duration: -1, extra: { summonCreatures } },
    });
  }

  public override tick(char: ICharacter, effect: IStatusEffect) {
    super.tick(char, effect);

    targetGetPossibleAOE(char, char, 0).forEach((target) => {
      commandRegistryGet('Asper').use(char, target, {
        overrideEffect: { name: 'Asper', extra: { potency: 50 } },
      });
      commandRegistryGet('Disease').use(char, target, {
        overrideEffect: { name: 'Disease', extra: { potency: 50 } },
      });
    });
  }

  public override unapply(char: ICharacter) {
    effectRemoveByName(char, 'Invulnerable');
  }
}
