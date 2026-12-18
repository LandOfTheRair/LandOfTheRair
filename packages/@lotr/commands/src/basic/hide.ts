import { SkillCommand } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import {
  visibilityCanHide,
  visibilityReasonUnableToHide,
} from '@lotr/visibility';
import { effectAdd } from '@lotr/effects-engine';

export class Hide extends SkillCommand {
  override aliases = ['hide'];
  override canBeInstant = false;
  override canBeFast = false;

  override canUse(char: ICharacter) {
    return visibilityCanHide(char);
  }

  override execute(char: ICharacter) {
    this.use(char);
  }

  override use(char: ICharacter) {
    if (!visibilityCanHide(char)) {
      this.sendMessage(char, visibilityReasonUnableToHide(char));
      return;
    }

    effectAdd(char, '', 'Hidden', {
      effect: { duration: -1 },
    });
  }
}
