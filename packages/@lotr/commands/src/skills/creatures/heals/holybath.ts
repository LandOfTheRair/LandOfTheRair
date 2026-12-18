import { SpellCommand } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { effectHasSimilar } from '@lotr/effects-engine';

export class HolyBath extends SpellCommand {
  override aliases = ['holybath', 'cast holybath'];
  override requiresLearn = true;
  override targetsFriendly = true;
  override canTargetSelf = true;
  override spellRef = 'HolyBath';

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return (
      super.canUse(caster, target) && !effectHasSimilar(target, 'PersistentAOE')
    );
  }

  override use(executor: ICharacter, target: ICharacter) {
    super.use(executor, executor);
  }
}
