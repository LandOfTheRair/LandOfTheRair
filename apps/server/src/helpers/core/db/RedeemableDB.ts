import { Injectable } from 'injection-js';
import { itemCreate, itemGet, itemPropertyGet } from '@lotr/content';
import { ItemClass } from '@lotr/interfaces';
import {
  MarketPickup,
  ObjectId,
  Redeemable,
  dbCollectionGet,
  dbSave,
  dbFindSingle,
  dbRedeemableClaimRelease,
  dbRedeemableClaimReserve,
} from '@lotr/db';

import { BaseService } from '../../../models/BaseService';

@Injectable()
export class RedeemableDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(Redeemable);
    coll.createIndex({ code: 1 }, { unique: true });
  }

  public async claimRedeemable(
    code: string,
    claimingAccount: string,
  ): Promise<Redeemable> {
    const redeemable = await dbFindSingle<Redeemable>(Redeemable, {
      code,
    });
    if (!redeemable) {
      throw new Error('Code is not valid.');
    }

    if (
      redeemable.maxUses &&
      redeemable.claimedBy.length >= redeemable.maxUses &&
      redeemable.maxUses !== -1
    ) {
      throw new Error('Maximum uses for code.');
    }

    if (redeemable.expiresAt && Date.now() > redeemable.expiresAt) {
      throw new Error('Code has expired.');
    }

    if (
      redeemable.forAccountName &&
      claimingAccount !== redeemable.forAccountName
    ) {
      throw new Error('You cannot claim this code.');
    }

    if (redeemable.claimedBy.includes(claimingAccount)) {
      throw new Error('You have already claimed this code.');
    }

    if (!(await dbRedeemableClaimReserve(redeemable, claimingAccount))) {
      throw new Error('This code could not be claimed.');
    }

    redeemable.claimedBy.push(claimingAccount);

    try {
      await this.createPickupFromRedeemable(claimingAccount, redeemable);
    } catch (e) {
      await dbRedeemableClaimRelease(redeemable, claimingAccount);
      throw e;
    }

    return redeemable;
  }

  private async createPickupFromRedeemable(
    username: string,
    redeemable: Redeemable,
  ): Promise<any> {
    if (redeemable.gold) {
      const pickup: MarketPickup = new MarketPickup();
      pickup._id = new ObjectId();
      pickup.username = username;
      pickup.gold = redeemable.gold;

      await dbSave(pickup);
    }

    if (redeemable.item) {
      const pickup: MarketPickup = new MarketPickup();
      pickup._id = new ObjectId();
      pickup.username = username;

      const item = itemCreate(redeemable.item);
      const itemDefinition = itemGet(item.name);

      pickup.itemInfo = {
        condition: 20000,
        cosmetic: '',
        uuid: item.uuid,
        sprite: itemPropertyGet(item, 'sprite') ?? 0,
        itemClass: itemPropertyGet(item, 'itemClass') ?? ItemClass.Rock,
        requirements: itemPropertyGet(item, 'requirements') ?? {},
        itemOverride: Object.assign({}, itemDefinition, item),
      };

      await dbSave(pickup);
    }
  }
}
