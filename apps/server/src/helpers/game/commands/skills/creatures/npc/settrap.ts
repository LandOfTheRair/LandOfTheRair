import { isPlayer } from '@lotr/characters';
import { itemPropertyGet } from '@lotr/content';
import { SpellCommand } from '@lotr/core';
import type { ICharacter } from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { inventoryRemoveItemsFromSackByUUID } from '@lotr/inventory';

export class SetTrap extends SpellCommand {
  override aliases = ['settrap'];
  override requiresLearn = true;

  override canUse(caster: ICharacter): boolean {
    return !!caster.items.sack.items.find((x) => {
      const itemClass = itemPropertyGet(x, 'itemClass');
      return itemClass === ItemClass.Trap;
    });
  }

  override mpCost(): number {
    return 0;
  }

  override use(executor: ICharacter) {
    if (isPlayer(executor)) return;

    const trap = executor.items.sack.items.find((x) => {
      const itemClass = itemPropertyGet(x, 'itemClass');
      return itemClass === ItemClass.Trap;
    });

    if (!trap) return;

    this.game.trapHelper.placeTrap(executor.x, executor.y, executor, trap);

    inventoryRemoveItemsFromSackByUUID(executor, [trap.uuid]);
  }
}
