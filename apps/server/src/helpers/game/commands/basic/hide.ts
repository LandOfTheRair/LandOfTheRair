import { SkillCommand } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import {
  visibilityCanHide,
  visibilityReasonUnableToHide,
} from '@lotr/visibility';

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

    this.game.effectHelper.addEffect(char, '', 'Hidden', {
      effect: { duration: -1 },
    });
  }
}
