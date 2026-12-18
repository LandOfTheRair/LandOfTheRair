import type { IPlayer, ISimpleItem } from '@lotr/interfaces';
import {
  inventoryAddItemToBelt,
  inventoryAddItemToLocker,
  inventoryAddItemToPouch,
  inventoryAddItemToSack,
  inventoryBeltSpaceLeft,
  inventoryCanAddItemToBelt,
  inventoryCanAddItemToLocker,
  inventoryCanAddItemToPouch,
  inventoryCanAddItemToSack,
  inventoryGetLockerFromString,
  inventoryLockerSpaceLeft,
  inventoryPouchSpaceLeft,
  inventorySackSpaceLeft,
} from '@lotr/inventory';
import type { IMoveContext } from './context';

export interface IMoveContainer {
  fullMessage: string;
  takesCoinsWhenFull?: boolean;
  spaceLeft: (player: IPlayer) => number;
  canAdd: (player: IPlayer, item: ISimpleItem) => boolean;
  add: (player: IPlayer, item: ISimpleItem) => void;
}

const sack: IMoveContainer = {
  fullMessage: 'Your sack is full.',
  takesCoinsWhenFull: true,
  spaceLeft: inventorySackSpaceLeft,
  canAdd: inventoryCanAddItemToSack,
  add: inventoryAddItemToSack,
};

const belt: IMoveContainer = {
  fullMessage: 'Your belt is full.',
  spaceLeft: inventoryBeltSpaceLeft,
  canAdd: inventoryCanAddItemToBelt,
  add: inventoryAddItemToBelt,
};

const pouch: IMoveContainer = {
  fullMessage: 'Your pouch is full.',
  spaceLeft: inventoryPouchSpaceLeft,
  canAdd: inventoryCanAddItemToPouch,
  add: inventoryAddItemToPouch,
};

function lockerContainer({ player, destSlot }: IMoveContext): IMoveContainer {
  const locker = inventoryGetLockerFromString(player, destSlot);
  return {
    fullMessage: 'Your locker is full.',
    spaceLeft: (char) => inventoryLockerSpaceLeft(char, locker),
    canAdd: (char, item) => inventoryCanAddItemToLocker(char, item, locker),
    add: (char, item) => inventoryAddItemToLocker(char, item, locker),
  };
}

export const containers: Record<string, (ctx: IMoveContext) => IMoveContainer> =
  {
    S: () => sack,
    B: () => belt,
    D: () => pouch,
    W: lockerContainer,
  };
