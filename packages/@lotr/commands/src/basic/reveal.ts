import { SkillCommand } from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { ICharacter } from '@lotr/interfaces';
import { effectRemoveByName } from '@lotr/effects-engine';

export class Reveal extends SkillCommand {
  override aliases = ['reveal'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(char: ICharacter) {
    this.use(char);
  }

  override use(char: ICharacter) {
    if (!hasEffect(char, 'Hidden') && !hasEffect(char, 'Shadowmeld')) {
      this.sendMessage(char, 'You are not hidden!');
      return;
    }

    effectRemoveByName(char, 'Hidden');
    effectRemoveByName(char, 'Shadowmeld');
  }
}
