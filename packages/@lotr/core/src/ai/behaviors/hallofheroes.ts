import type { Parser } from 'muud';

import type {
  IAIBehavior,
  IHallOfHeroesBehavior,
  INPC,
  IServerGame,
} from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { itemCreate } from '@lotr/content';

export class HallOfHeroesBehavior implements IAIBehavior {
  init(
    game: IServerGame,
    npc: INPC,
    parser: Parser,
    behavior: IHallOfHeroesBehavior,
  ) {
    const { body, leftHand, rightHand } = behavior;

    if (body) {
      game.characterHelper.setEquipmentSlot(
        npc,
        ItemSlot.Armor,
        itemCreate(body),
      );
    }

    if (leftHand) {
      game.characterHelper.setEquipmentSlot(
        npc,
        ItemSlot.LeftHand,
        itemCreate(leftHand),
      );
    }

    if (rightHand) {
      game.characterHelper.setEquipmentSlot(
        npc,
        ItemSlot.RightHand,
        itemCreate(rightHand),
      );
    }

    parser
      .addCommand('hello')
      .setSyntax(['hello'])
      .setLogic(async () => behavior.message);
  }

  tick() {}
}
