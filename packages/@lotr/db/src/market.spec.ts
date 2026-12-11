import type { IMarketItemInfo } from '@lotr/interfaces';
import { ObjectId } from 'mongodb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dbMarketListingCount,
  dbMarketListingGet,
  dbMarketListingRemove,
  dbMarketPickupFromItemInfoCreate,
  dbMarketPickupFromSaleCreate,
  dbMarketPickupGet,
  dbMarketPickupRemove,
} from './market';
import { MarketListing } from './models/orm/MarketListing';
import { MarketPickup } from './models/orm/MarketPickup';

const marketStore = vi.hoisted(() => ({
  findSingle: vi.fn(),
  findMany: vi.fn(),
  removeSingle: vi.fn(),
  save: vi.fn(),
}));

vi.mock('./database', () => ({
  dbFindSingle: marketStore.findSingle,
  dbFindMany: marketStore.findMany,
  dbRemoveSingle: marketStore.removeSingle,
  dbSave: marketStore.save,
}));

const validId = new ObjectId().toHexString();

describe('market db', () => {
  beforeEach(() => vi.clearAllMocks());

  it('skips invalid ids without a lookup', async () => {
    expect(await dbMarketListingGet('nope')).toBeNull();
    expect(await dbMarketPickupGet('nope')).toBeNull();
    expect(marketStore.findSingle).not.toHaveBeenCalled();
  });

  it('looks up listings and pickups by object id', async () => {
    marketStore.findSingle.mockResolvedValueOnce('listing');
    marketStore.findSingle.mockResolvedValueOnce('pickup');

    expect(await dbMarketListingGet(validId)).toBe('listing');
    expect(await dbMarketPickupGet(validId)).toBe('pickup');

    const [[listingEntity, listingFilter], [pickupEntity, pickupFilter]] =
      marketStore.findSingle.mock.calls;
    expect(listingEntity).toBe(MarketListing);
    expect(pickupEntity).toBe(MarketPickup);
    expect(listingFilter._id).toBeInstanceOf(ObjectId);
    expect(listingFilter._id.toHexString()).toBe(validId);
    expect(pickupFilter._id.toHexString()).toBe(validId);
  });

  it('reports whether a removal deleted exactly one document', async () => {
    marketStore.removeSingle.mockResolvedValueOnce({ deletedCount: 1 });
    marketStore.removeSingle.mockResolvedValueOnce({ deletedCount: 0 });
    marketStore.removeSingle.mockResolvedValueOnce({ deletedCount: 1 });
    marketStore.removeSingle.mockResolvedValueOnce({ deletedCount: 0 });

    expect(await dbMarketListingRemove(validId)).toBe(true);
    expect(await dbMarketListingRemove(validId)).toBe(false);
    expect(await dbMarketPickupRemove(validId)).toBe(true);
    expect(await dbMarketPickupRemove(validId)).toBe(false);

    const calls = marketStore.removeSingle.mock.calls;
    expect(calls.map(([entity]) => entity)).toEqual([
      MarketListing,
      MarketListing,
      MarketPickup,
      MarketPickup,
    ]);
    expect(calls[0][1]._id.toHexString()).toBe(validId);
    expect(calls[2][1]._id.toHexString()).toBe(validId);
  });

  it('counts listings by seller', async () => {
    marketStore.findMany.mockResolvedValue([{}, {}, {}]);

    expect(await dbMarketListingCount('seller')).toBe(3);
    expect(marketStore.findMany).toHaveBeenCalledWith(MarketListing, {
      'listingInfo.seller': 'seller',
    });
  });

  it('creates an item pickup with no gold', async () => {
    marketStore.save.mockResolvedValue('saved');
    const itemInfo = { uuid: 'abc' } as IMarketItemInfo;

    expect(await dbMarketPickupFromItemInfoCreate('buyer', itemInfo)).toBe(
      'saved',
    );

    const [pickup] = marketStore.save.mock.calls[0];
    expect(pickup).toBeInstanceOf(MarketPickup);
    expect(pickup._id).toBeInstanceOf(ObjectId);
    expect(pickup).toMatchObject({ gold: 0, itemInfo, username: 'buyer' });
  });

  it('creates a gold pickup with no item', async () => {
    marketStore.save.mockResolvedValue('saved');

    expect(await dbMarketPickupFromSaleCreate('seller', 500)).toBe('saved');

    const [pickup] = marketStore.save.mock.calls[0];
    expect(pickup).toBeInstanceOf(MarketPickup);
    expect(pickup._id).toBeInstanceOf(ObjectId);
    expect(pickup).toMatchObject({ gold: 500, username: 'seller' });
    expect(pickup.itemInfo).toBeUndefined();
  });
});
