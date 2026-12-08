import { Injectable } from 'injection-js';

import { wsSendToSocket } from '@lotr/core';
import type { IPlayer } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { premiumHasSharedLocker } from '@lotr/premium';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class LockerHelper extends BaseService {
  public init() {}

  public openLocker(player: IPlayer, lockerName: string) {
    this.ensureLockerExists(player, lockerName);

    const lockers: any[] = [];

    Object.keys(player.lockers?.lockers ?? {}).forEach((checkLockerId) => {
      if (checkLockerId.includes(' ')) {
        delete player.lockers.lockers[checkLockerId];
        return;
      }

      lockers.push(checkLockerId);
    });

    const showLockers = lockers.slice().sort();

    if (premiumHasSharedLocker(player)) {
      Object.keys(player.accountLockers?.lockers ?? {}).forEach(
        (checkLockerId) => {
          showLockers.unshift(checkLockerId);
        },
      );
    }

    showLockers.unshift('Materials');

    wsSendToSocket(player.username, {
      action: GameAction.LockerActionShow,
      lockerName,
      showLockers,
      playerLockers: player.lockers.lockers,
      accountLockers: player.accountLockers.lockers,
    });
  }

  private ensureLockerExists(player: IPlayer, lockerId: string): void {
    if (lockerId.includes('Shared')) {
      throw new Error('Trying to ensure a shared locker exists');
    }

    if (!player.lockers.lockers) player.lockers.lockers = {};
    if (!player.lockers.lockers[lockerId]) {
      player.lockers.lockers[lockerId] = { items: [] };
    }
  }
}
