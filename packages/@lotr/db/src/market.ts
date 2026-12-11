import type { IMarketItemInfo } from '@lotr/interfaces';
import { ObjectId } from 'mongodb';
import { dbFindMany, dbFindSingle, dbRemoveSingle, dbSave } from './database';
import { MarketListing } from './models/orm/MarketListing';
import { MarketPickup } from './models/orm/MarketPickup';

export async function dbMarketListingGet(
  id: string,
): Promise<MarketListing | null> {
  if (!ObjectId.isValid(id)) return null;

  return dbFindSingle<MarketListing>(MarketListing, {
    _id: new ObjectId(id),
  });
}

export async function dbMarketPickupGet(
  id: string,
): Promise<MarketPickup | null> {
  if (!ObjectId.isValid(id)) return null;

  return dbFindSingle<MarketPickup>(MarketPickup, {
    _id: new ObjectId(id),
  });
}

// false if a concurrent request already removed it
export async function dbMarketListingRemove(id: string): Promise<boolean> {
  const result = await dbRemoveSingle<MarketListing>(MarketListing, {
    _id: new ObjectId(id),
  });
  return result.deletedCount === 1;
}

export async function dbMarketPickupRemove(id: string): Promise<boolean> {
  const result = await dbRemoveSingle<MarketPickup>(MarketPickup, {
    _id: new ObjectId(id),
  });
  return result.deletedCount === 1;
}

export async function dbMarketListingCount(username: string): Promise<number> {
  const listings = await dbFindMany<MarketListing>(MarketListing, {
    'listingInfo.seller': username,
  });
  return listings.length;
}

export async function dbMarketPickupFromItemInfoCreate(
  username: string,
  itemInfo: IMarketItemInfo,
): Promise<any> {
  const pickup: MarketPickup = new MarketPickup();
  pickup._id = new ObjectId();

  pickup.gold = 0;
  pickup.itemInfo = itemInfo;
  pickup.username = username;

  return dbSave(pickup);
}

export async function dbMarketPickupFromSaleCreate(
  username: string,
  saleValue: number,
): Promise<any> {
  const pickup: MarketPickup = new MarketPickup();
  pickup._id = new ObjectId();

  pickup.gold = saleValue;
  pickup.username = username;

  return dbSave(pickup);
}
