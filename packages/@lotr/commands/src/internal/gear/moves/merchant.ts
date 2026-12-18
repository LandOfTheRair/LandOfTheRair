import type { VendorBehavior } from '@lotr/ai';
import {
  dailyItemBuy,
  dailyItemCanBuy,
  dailyItemIsDaily,
  itemCreate,
} from '@lotr/content';
import { hasCurrency, loseCurrency } from '@lotr/currency';
import type {
  CurrencyType,
  ICharacter,
  INPC,
  ISimpleItem,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';
import type { IMoveContainer } from './containers';
import type { IMoveContext, IMoveSource } from './context';

export interface IMerchantOffer {
  item: ISimpleItem;
  cost: number;
  currency?: CurrencyType;
  isDaily: boolean;
}

export function vendorBehaviorGet(npc: ICharacter): VendorBehavior | undefined {
  return ((npc as INPC).behaviors || []).find(
    (b) => (b as VendorBehavior).vendorItems,
  ) as VendorBehavior | undefined;
}

export function merchantIsNearby(
  { player, notify }: IMoveContext,
  npcUUID: string,
): ICharacter | undefined {
  const npc = targetGetFirstPossibleInViewRange(player, npcUUID);
  if (!npc) {
    notify('You do not see that person.');
    return undefined;
  }

  if (distanceFrom(player, npc) > 2) {
    notify('You are too far away from that person!');
    return undefined;
  }

  return npc;
}

function vendorItemGet(
  { player, srcSlot, notify }: IMoveContext,
  npc: ICharacter,
  vendor: VendorBehavior,
): ISimpleItem | undefined {
  const [, subtype, subslot] = srcSlot.split(':') as [string, string, string];
  const stock = subtype === 'v' ? vendor.vendorItems : vendor.vendorDailyItems;

  const item = stock?.[+subslot];
  if (!item) {
    notify('Invalid item move origin.');
    return undefined;
  }

  if (dailyItemIsDaily(item) && !dailyItemCanBuy(player, item)) {
    notify(`**${npc.name}**: Those are sold out for today, come back later!`);
    return undefined;
  }

  return item;
}

export function merchantOfferGet(
  ctx: IMoveContext,
): IMerchantOffer | undefined {
  const npc = merchantIsNearby(ctx, ctx.srcSlot.split(':')[0]!);
  if (!npc) return undefined;

  const vendor = vendorBehaviorGet(npc);
  if (!vendor) {
    ctx.notify('That person is not a merchant!');
    return undefined;
  }

  const item = vendorItemGet(ctx, npc, vendor);
  if (!item) return undefined;

  return {
    item,
    cost: item.mods.value ?? 0,
    currency: vendor.vendorCurrency,
    isDaily: dailyItemIsDaily(item),
  };
}

function merchantItemCreate({ item, cost }: IMerchantOffer): ISimpleItem {
  const createdItem = itemCreate(item.name);
  createdItem.mods.sellValue = cost;
  return createdItem;
}

// buying one item into a hand
export function merchantSource(ctx: IMoveContext): IMoveSource | undefined {
  const { player, notify } = ctx;
  const offer = merchantOfferGet(ctx);
  if (!offer) return undefined;

  const { item, cost, currency, isDaily } = offer;
  if (!hasCurrency(player, cost, currency)) {
    notify('You do not have enough to buy that!');
    return undefined;
  }

  return {
    item,
    take: () => merchantItemCreate(offer),
    settle: () => {
      loseCurrency(player, cost, currency);
      if (isDaily) dailyItemBuy(player, item);
    },
  };
}

export function merchantBuyInto(
  { player, destSlot }: IMoveContext,
  offer: IMerchantOffer,
  container: IMoveContainer,
): void {
  const { item, cost, currency, isDaily } = offer;
  const wanted = Math.min(container.spaceLeft(player), +destSlot);
  const buyable = isDaily ? Math.min(1, wanted) : wanted;

  for (let i = 0; i < buyable; i++) {
    const createdItem = merchantItemCreate(offer);

    // a purchase cut short does not count as the daily one
    if (
      !hasCurrency(player, cost, currency) ||
      !container.canAdd(player, createdItem)
    ) {
      return;
    }

    loseCurrency(player, cost, currency);
    container.add(player, createdItem);
  }

  if (isDaily) dailyItemBuy(player, item);
}
