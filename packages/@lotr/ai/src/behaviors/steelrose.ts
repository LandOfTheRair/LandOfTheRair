import { discordMarketplaceSend } from '@lotr/discord';
import type { Parser } from 'muud';

import type {
  IAIBehavior,
  IItem,
  IItemDefinition,
  INPC,
  IPlayer,
  IServerGame,
  ISimpleItem,
  ISteelroseBehavior,
} from '@lotr/interfaces';
import { Currency, GameAction, ItemClass, ItemSlot } from '@lotr/interfaces';
import {
  calculateListingFee,
  cleanNumber,
  distanceFrom,
  itemListError,
} from '@lotr/shared';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {
  itemGet,
  settingGameGet,
  itemCreate,
  itemPropertyGet,
} from '@lotr/content';
import { gainCurrency, hasCurrency, loseCurrency } from '@lotr/currency';
import { premiumMarketListingsMax } from '@lotr/premium';
import { worldMapStateGetForCharacter, worldPlayerGet } from '@lotr/world';
import { equipmentSlotSet } from '@lotr/equipment';
import {
  MarketListing,
  ObjectId,
  dbMarketListingCount,
  dbMarketListingGet,
  dbMarketListingRemove,
  dbMarketPickupFromItemInfoCreate,
  dbMarketPickupFromSaleCreate,
  dbMarketPickupGet,
  dbMarketPickupRemove,
  dbSave,
} from '@lotr/db';
import { messageSendSimple } from '@lotr/messages';

// a player who quit during a wait was already saved, so nothing done to them now would last
function hasLeftGame(player: IPlayer): boolean {
  return worldPlayerGet(player.username) !== player;
}

async function marketItemList(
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

export class SteelroseBehavior implements IAIBehavior {
  init(
    game: IServerGame,
    npc: INPC,
    parser: Parser,
    behavior: ISteelroseBehavior,
  ) {
    parser
      .addCommand('hello')
      .setSyntax(['hello'])
      .setLogic(async ({ env }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        env?.callbacks.emit({
          action: GameAction.NPCActionShowMarket,
          npcUUID: npc.uuid,
          npcName: npc.name,
          npcSprite: npc.sprite,
        });

        return `Hello, ${player.name}! Welcome to the Steelrose Market!`;
      });

    parser
      .addCommand('buy')
      .setSyntax(['buy <string:listingid*>'])
      .setLogic(async ({ env, args }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        const listing = args['listingid*'];

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        const listingRef = await dbMarketListingGet(listing);
        if (hasLeftGame(player)) return 'You do not exist.';
        if (!listingRef) return 'That listing is no longer valid!';

        if (listingRef.listingInfo.seller === player.username) {
          if (!(await dbMarketListingRemove(listing))) {
            return 'That listing is no longer valid!';
          }

          await dbMarketPickupFromItemInfoCreate(
            player.username,
            listingRef.itemInfo,
          );
          return "I've cancelled your listing!";
        }

        if (!hasCurrency(player, listingRef.listingInfo.price, Currency.Gold)) {
          return 'You do not have enough gold!';
        }
        loseCurrency(player, listingRef.listingInfo.price, Currency.Gold);

        if (!(await dbMarketListingRemove(listing))) {
          gainCurrency(player, listingRef.listingInfo.price, Currency.Gold);
          return 'That listing is no longer valid!';
        }

        await dbMarketPickupFromItemInfoCreate(
          player.username,
          listingRef.itemInfo,
        );
        await dbMarketPickupFromSaleCreate(
          listingRef.listingInfo.seller,
          listingRef.listingInfo.price,
        );

        return 'The item was purchased successfully!';
      });

    parser
      .addCommand('sell')
      .setSyntax(['sell <string:price*>'])
      .setLogic(async ({ env, args }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        const price = cleanNumber(args['price*'], 0, {
          round: true,
          floor: true,
        });

        if (isNaN(price) || price <= 0) {
          return 'That price does not work in this market!';
        }
        if (price > 1_000_000_000_000) return 'That price is a bit too high!';

        // load this first, so the checks below see the hand as it is after the await
        const curListings = await dbMarketListingCount(player.username);
        if (hasLeftGame(player)) return 'You do not exist.';

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        const sellItem = player.items.equipment[ItemSlot.RightHand];
        if (!sellItem) {
          return 'You need to hold an item in your right hand to sell it!';
        }

        const listingError = itemListError(
          player,
          sellItem,
          itemGet(sellItem.name)!,
          price,
        );
        if (listingError) return listingError;

        const maxListingSetting =
          settingGameGet('npcscript', 'steelrose.maxListings') ?? 25;

        const maxListings = premiumMarketListingsMax(player, maxListingSetting);

        if (curListings >= maxListings) {
          return 'You have too many items on the market board right now!';
        }

        // empty the hand before the save, or the item can be moved and kept while it lists
        equipmentSlotSet(player, ItemSlot.RightHand, undefined);

        try {
          await marketItemList(player, sellItem, price);
        } catch (e) {
          if (!player.items.equipment[ItemSlot.RightHand]) {
            equipmentSlotSet(player, ItemSlot.RightHand, sellItem);
          } else {
            worldMapStateGetForCharacter(player)?.addItemToGround(
              player.x,
              player.y,
              sellItem,
              true,
            );
          }
          throw e;
        }

        discordMarketplaceSend(player, sellItem, price);

        return "I've listed the item for sale!";
      });

    parser
      .addCommand('take')
      .setSyntax(['take <string:pickupid*>'])
      .setLogic(async ({ env, args }) => {
        const player: IPlayer = env?.player;
        if (!player) return 'You do not exist.';

        const pickup = args['pickupid*'];

        if (distanceFrom(player, npc) > 2) return 'Please come closer.';

        const pickupRef = await dbMarketPickupGet(pickup);
        if (hasLeftGame(player)) return 'You do not exist.';
        if (!pickupRef || pickupRef.username !== player.username) {
          return 'That pickup is no longer valid!';
        }

        if (pickupRef.itemInfo && player.items.equipment[ItemSlot.RightHand]) {
          return 'Empty your right hand to pick that up!';
        }
        if (!(await dbMarketPickupRemove(pickup))) {
          return 'That pickup is no longer valid!';
        }

        gainCurrency(player, pickupRef.gold ?? 0, Currency.Gold);

        if (pickupRef.itemInfo) {
          const item = itemCreate(pickupRef.itemInfo.itemOverride.name ?? '');
          if (!item) return 'Something bad happened!';

          item.mods =
            (pickupRef.itemInfo.itemOverride as ISimpleItem).mods ?? {};
          item.mods.condition = pickupRef.itemInfo.condition ?? 20000;
          item.uuid = pickupRef.itemInfo.uuid;

          // the hand may have been filled during the await, so don't overwrite it
          if (player.items.equipment[ItemSlot.RightHand]) {
            worldMapStateGetForCharacter(player)?.addItemToGround(
              player.x,
              player.y,
              item,
              true,
            );
            return 'Your hands were full, so I put it on the ground!';
          }

          equipmentSlotSet(player, ItemSlot.RightHand, item);
        }

        return 'The item was taken successfully!';
      });
  }

  tick() {}
}
