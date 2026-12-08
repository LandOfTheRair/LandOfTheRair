import { has } from 'lodash';

import type { IItemContainer, IPlayer } from '@lotr/interfaces';

function lockersFor(player: IPlayer, locker: string) {
  return locker.includes('Shared')
    ? player.accountLockers.lockers
    : player.lockers.lockers;
}

export function inventoryHasLockerFromString(
  player: IPlayer,
  lockerString: string,
): boolean {
  const [, locker = ''] = lockerString.split(':');

  // own keys only, so names like __proto__ don't resolve to prototypes
  const lockers = lockersFor(player, locker);
  return has(lockers, [locker]) && !!lockers[locker];
}

export function inventoryGetLockerFromString(
  player: IPlayer,
  lockerString: string,
): IItemContainer {
  const [, locker = ''] = lockerString.split(':');
  return lockersFor(player, locker)?.[locker] as IItemContainer;
}
