import * as crypto from 'crypto';
import { chunk } from 'lodash';
import { ObjectId } from 'mongodb';
import { dbCollectionGet, dbSave } from './database';
import { Redeemable } from './models/orm/Redeemable';

function redeemableCodeGenerate(): string {
  return chunk(crypto.randomBytes(10).toString('hex'), 5)
    .map((x) => x.join(''))
    .join('-')
    .toUpperCase();
}

export async function dbRedeemableCreate(
  opts: Partial<Redeemable>,
): Promise<Redeemable> {
  const entry = new Redeemable();
  entry._id = new ObjectId();
  entry.timestamp = Date.now();
  entry.code = redeemableCodeGenerate();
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

  await dbSave(entry);

  return entry;
}

// atomic so concurrent claims can't exceed maxUses or double-claim
export async function dbRedeemableClaimReserve(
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

  const result = await dbCollectionGet(Redeemable).updateOne(filter, {
    $push: { claimedBy: claimingAccount },
  });

  return result.modifiedCount === 1;
}

export async function dbRedeemableClaimRelease(
  redeemable: Redeemable,
  claimingAccount: string,
): Promise<void> {
  await dbCollectionGet(Redeemable).updateOne(
    { _id: redeemable._id },
    { $pull: { claimedBy: claimingAccount } },
  );
}
