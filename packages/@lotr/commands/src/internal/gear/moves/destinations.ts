import { worldItemDropLocationGet } from '@lotr/core';
import { equipmentSlotSet } from '@lotr/equipment';
import type { IPlayer, ISimpleItem } from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { inventoryCanSellItem, inventorySellItem } from '@lotr/inventory';
import { containers } from './containers';
import type { IMoveContext, MovePlacer } from './context';
import { equipSlotGet } from './equipslot';

// checks the item can go there, and returns what puts it there
type DestinationResolver = (
  ctx: IMoveContext,
  item: ISimpleItem,
) => MovePlacer | undefined;

const { RightHand, LeftHand } = ItemSlot;

export function handsSwap(player: IPlayer): void {
  const { [RightHand]: rightHand, [LeftHand]: leftHand } =
    player.items.equipment;
  equipmentSlotSet(player, LeftHand, rightHand);
  equipmentSlotSet(player, RightHand, leftHand);
}

const handDestination =
  (hand: ItemSlot, otherHand: ItemSlot): DestinationResolver =>
  ({ player, notify }) => {
    const { [hand]: held, [otherHand]: otherHeld } = player.items.equipment;
    if (held && otherHeld) {
      notify('Your hands are full.');
      return undefined;
    }

    return (take) => {
      const item = take();
      if (held) equipmentSlotSet(player, otherHand, held);
      equipmentSlotSet(player, hand, item);
    };
  };

const equipmentDestination: DestinationResolver = (
  { player, notify },
  item,
) => {
  const slot = equipSlotGet(player, item);
  if (!slot) {
    notify("That item doesn't fit there.");
    return undefined;
  }

  if (player.items.equipment[slot]) {
    notify('You already have something equipped there!');
    return undefined;
  }

  return (take) => equipmentSlotSet(player, slot, take());
};

const groundDestination: DestinationResolver =
  ({ player }) =>
  (take) => {
    const item = take();
    const { state, x, y } = worldItemDropLocationGet(
      player,
      player.x,
      player.y,
    );
    state.addItemToGround(x, y, item);
  };

const merchantDestination: DestinationResolver = ({ player, notify }, item) => {
  if (!inventoryCanSellItem(player, item)) {
    notify("The merchant won't accept that.");
    return undefined;
  }

  return (take) => inventorySellItem(player, take());
};

const containerDestination: DestinationResolver = (ctx, item) => {
  const { player, dest, notify } = ctx;
  const container = containers[dest]!(ctx);
  if (!container.canAdd(player, item)) {
    notify(container.fullMessage);
    return undefined;
  }

  // added before it is taken, since clearing a slot can change what fits
  return (take) => {
    container.add(player, item);
    take();
  };
};

export const destinations: Record<string, DestinationResolver> = {
  R: handDestination(RightHand, LeftHand),
  L: handDestination(LeftHand, RightHand),
  E: equipmentDestination,
  G: groundDestination,
  M: merchantDestination,
  B: containerDestination,
  S: containerDestination,
  D: containerDestination,
  W: containerDestination,
};
