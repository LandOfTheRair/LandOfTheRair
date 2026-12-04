import * as crypto from 'crypto';
import { Injectable } from 'injection-js';
import { ObjectId } from 'mongodb';

import { chunk } from 'lodash';
import { Redeemable } from '../../../models';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class RedeemableDB extends BaseService {
  public async init() {
    const coll = this.game.db.getCollection(Redeemable);
    coll.createIndex({ code: 1 }, { unique: true });
  }

  private generateCode(): string {
    return chunk(crypto.randomBytes(10).toString('hex'), 5)
      .map((x) => x.join(''))
      .join('-')
      .toUpperCase();
  }

  public async addRedeemable(opts: Partial<Redeemable>): Promise<Redeemable> {
    const entry = new Redeemable();
    entry._id = new ObjectId();
    entry.timestamp = Date.now();
    entry.code = this.generateCode();
    entry.claimedBy = [];

    if (opts.forAccountName) {
      entry.forAccountName = opts.forAccountName;
    }

    if (opts.expiresAt) {
      entry.expiresAt = opts.expiresAt;
    }

    if (opts.maxUses) {
      entry.maxUses = opts.maxUses;
    }

    if (opts.item) {
      entry.item = opts.item;
    }

    if (opts.gold) {
      entry.gold = opts.gold;
    }

    if (!opts.item && !opts.gold) {
      throw new Error('Invalid redeemable; would result in nothing.');
    }

    await this.game.db.save(entry);

    return entry;
  }

  public async getRedeemable(code: string): Promise<Redeemable | null> {
    return this.game.db.findSingle<Redeemable>(Redeemable, { code });
  }

  public async claimRedeemable(
    code: string,
    claimingAccount: string,
  ): Promise<Redeemable> {
    const redeemable = await this.game.db.findSingle<Redeemable>(Redeemable, {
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

    if (!(await this.reserveClaim(redeemable, claimingAccount))) {
      throw new Error('This code could not be claimed.');
    }

    redeemable.claimedBy.push(claimingAccount);

    try {
      await this.game.marketDB.createPickupFromRedeemable(
        claimingAccount,
        redeemable,
      );
    } catch (e) {
      await this.game.db
        .getCollection(Redeemable)
        .updateOne(
          { _id: redeemable._id },
          { $pull: { claimedBy: claimingAccount } },
        );
      throw e;
    }

    return redeemable;
  }

  // atomic so concurrent claims can't exceed maxUses or double-claim
  private async reserveClaim(
    redeemable: Redeemable,
    claimingAccount: string,
  ): Promise<boolean> {
    const filter: Record<string, unknown> = {
      _id: redeemable._id,
      claimedBy: { $ne: claimingAccount },
    };

    if (redeemable.maxUses && redeemable.maxUses !== -1) {
      filter[`claimedBy.${redeemable.maxUses - 1}`] = { $exists: false };
    }

    const result = await this.game.db
      .getCollection(Redeemable)
      .updateOne(filter, { $push: { claimedBy: claimingAccount } });

    return result.modifiedCount === 1;
  }
}
