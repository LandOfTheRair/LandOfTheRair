import { itemGet, itemPropertyGet, itemCreate } from '@lotr/content';
import { loseCurrency } from '@lotr/currency';
import type {
  IItem,
  IItemDefinition,
  IMarketItemInfo,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { Currency, ItemClass } from '@lotr/interfaces';
import { calculateListingFee } from '@lotr/shared';
import { Injectable } from 'injection-js';
import type { Redeemable } from '@lotr/db';
import {
  ObjectId,
  MarketListing,
  MarketPickup,
  dbFindSingle,
  dbRemoveSingle,
  dbFindMany,
  dbSave,
} from '@lotr/db';
import { BaseService } from '../../../models/BaseService';
import { messageSendSimple } from '@lotr/messages';

@Injectable()
export class MarketDB extends BaseService {
  public async init() {}

  public async getListingById(id: string): Promise<MarketListing | null> {
    if (!ObjectId.isValid(id)) return null;

    return dbFindSingle<MarketListing>(MarketListing, {
      _id: new ObjectId(id),
    });
  }

  public async getPickupById(id: string): Promise<MarketPickup | null> {
    if (!ObjectId.isValid(id)) return null;

    return dbFindSingle<MarketPickup>(MarketPickup, {
      _id: new ObjectId(id),
    });
  }

  // false if a concurrent request already removed it
  public async removeListingById(id: string): Promise<boolean> {
    const result = await dbRemoveSingle<MarketListing>(MarketListing, {
      _id: new ObjectId(id),
    });
    return result.deletedCount === 1;
  }

  public async removePickupById(id: string): Promise<boolean> {
    const result = await dbRemoveSingle<MarketPickup>(MarketPickup, {
      _id: new ObjectId(id),
    });
    return result.deletedCount === 1;
  }

  public async numberOfListings(username: string): Promise<number> {
    const listings = await dbFindMany<MarketListing>(MarketListing, {
      'listingInfo.seller': username,
    });
    return listings.length;
  }

  public async getPickupsByUsername(
    username: string,
  ): Promise<MarketPickup[] | null> {
    return dbFindMany<MarketPickup>(MarketPickup, { username });
  }

  public async listItem(
    player: IPlayer,
    item: ISimpleItem,
    price: number,
  ): Promise<any> {
    const itemDefinition = itemGet(item.name)!;
    const listingFee = calculateListingFee(itemDefinition, price);
    loseCurrency(player, listingFee, Currency.Gold);

    messageSendSimple(
      player,
      `You've spent ${listingFee.toLocaleString()} gold listing your item for sale.`,
    );

    const listing: MarketListing = new MarketListing();
    listing._id = new ObjectId();

    listing.itemId = item.name;
    listing.listingInfo = {
      listedAt: Date.now(),
      seller: player.username,
      price,
    };

    listing.itemInfo = {
      uuid: item.uuid,
      sprite: itemPropertyGet(item, 'sprite') ?? 0,
      itemClass: itemPropertyGet(item, 'itemClass') ?? ItemClass.Rock,
      requirements: itemPropertyGet(item, 'requirements') ?? {},
      cosmetic: itemPropertyGet(item, 'cosmetic')?.name ?? '',
      condition: itemPropertyGet(item, 'condition') ?? 20000,
      itemOverride: Object.assign({}, itemDefinition, item.mods, {
        mods: item.mods || {},
      }) as IItemDefinition & Partial<IItem> & ISimpleItem,
    };

    return dbSave(listing);
  }

  public async createPickupFromItemInfo(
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

  public async createPickupFromSale(
    username: string,
    saleValue: number,
  ): Promise<any> {
    const pickup: MarketPickup = new MarketPickup();
    pickup._id = new ObjectId();

    pickup.gold = saleValue;
    pickup.username = username;

    return dbSave(pickup);
  }

  public async createPickupFromRedeemable(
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
