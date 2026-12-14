import type { DamageArgs } from './combat';
import type { ICharacter } from './character';
import type { IStatusEffect } from './status-effect';

export interface IEffectRef {
  formatEffectName(char: ICharacter, effect: IStatusEffect): string;
  create(char: ICharacter, effect: IStatusEffect): void;
  apply(char: ICharacter, effect: IStatusEffect): void;
  tick(char: ICharacter, effect: IStatusEffect): void;
  unapply(char: ICharacter, effect: IStatusEffect): void;
  expire(char: ICharacter, effect: IStatusEffect): void;
  recast(effect: IStatusEffect, char: ICharacter, target: ICharacter): void;
  downcast(effect: IStatusEffect, char: ICharacter, target: ICharacter): void;
  incoming?(
    effect: IStatusEffect,
    char: ICharacter,
    attacker: ICharacter | undefined,
    args: DamageArgs,
    currentDamage: number,
  ): number;
  outgoing?(
    effect: IStatusEffect,
    char: ICharacter,
    target: ICharacter,
    args: DamageArgs,
  ): void;
}
