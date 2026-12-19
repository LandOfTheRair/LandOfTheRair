import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../spell';

export class Mug extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {}
}
