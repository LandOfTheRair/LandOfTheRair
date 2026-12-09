import { SpellCommand } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { effectHasSimilar } from '@lotr/effects-engine';

export class FrostfireMist extends SpellCommand {
  override aliases = ['frostfiremist', 'cast frostfiremist'];
  override requiresLearn = true;
  override targetsFriendly = true;
  override canTargetSelf = true;
  override spellRef = 'FrostfireMist';

  override canUse(caster: ICharacter, target: ICharacter): boolean {
    return (
      super.canUse(caster, target) && !effectHasSimilar(target, 'PersistentAOE')
    );
  }

  override use(executor: ICharacter, target: ICharacter) {
    super.use(executor, executor);
  }
}
