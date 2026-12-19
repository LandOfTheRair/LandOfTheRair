import { playerSkillGain } from '@lotr/core';
import { sample } from 'lodash';

import type {
  ICharacter,
  IPlayer,
  IStatusEffect,
  Skill,
} from '@lotr/interfaces';
import { Effect } from '../../effect';

export class PermanentSkill extends Effect {
  override apply(char: ICharacter, effect: IStatusEffect) {
    const randomSkill = sample(
      Object.keys(char.skills).filter((x) => char.skills[x as Skill]! > 0),
    ) as Skill;
    playerSkillGain(
      char as IPlayer,
      randomSkill,
      effect.effectInfo.potency ?? 1,
    );
    this.sendMessage(char, { message: 'You feel more skilled!' });
  }
}
