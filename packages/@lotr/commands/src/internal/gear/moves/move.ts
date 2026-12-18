import { moveAllowed } from './allowed';
import { containers } from './containers';
import type { IMoveContext } from './context';
import { destinations, handsSwap } from './destinations';
import { groundDeposit, groundPileGet, groundTakeInto } from './ground';
import { materialDeposit } from './materials';
import { merchantBuyInto, merchantOfferGet } from './merchant';
import { sources } from './sources';

const isHand = (slot: string) => slot === 'L' || slot === 'R';

function groundPileMove(ctx: IMoveContext): void {
  const pile = groundPileGet(ctx);
  if (!pile || !moveAllowed(ctx, pile.stacks[0]!.item)) return;
  if (ctx.dest === 'K') return groundDeposit(ctx, pile);

  groundTakeInto(ctx, pile, containers[ctx.dest]!(ctx));
}

function merchantBulkMove(ctx: IMoveContext): void {
  const offer = merchantOfferGet(ctx);
  if (!offer || !moveAllowed(ctx, offer.item)) return;

  merchantBuyInto(ctx, offer, containers[ctx.dest]!(ctx));
}

function singleItemMove(ctx: IMoveContext): void {
  const { src, dest } = ctx;
  const source = sources[src]!(ctx);
  if (!source || !moveAllowed(ctx, source.item)) return;
  if (dest === 'K') return materialDeposit(ctx, source);

  const place = destinations[dest]!(ctx, source.item);
  if (!place) return;

  place(source.take);
  source.settle?.();
}

export function itemMove(ctx: IMoveContext): void {
  const { player, src, dest } = ctx;
  if (isHand(src) && isHand(dest)) return handsSwap(player);
  if (src === 'G' && !isHand(dest) && dest !== 'E') return groundPileMove(ctx);
  if (src === 'M' && !isHand(dest)) return merchantBulkMove(ctx);

  singleItemMove(ctx);
}
