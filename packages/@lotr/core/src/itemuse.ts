import { cloneDeep, isNumber } from 'lodash';

import type {
  ICharacter,
  IItemEffect,
  IServerGame,
  IDialogChatAction,
  IPlayer,
  ISimpleItem,
  ItemSlot,
} from '@lotr/interfaces';
import { GameServerResponse, ItemClass, LearnedSpell } from '@lotr/interfaces';

import {
  itemCanGetBenefitsFrom,
  itemGet,
  itemIsOwnedBy,
  itemPropertiesGet,
  itemPropertyGet,
  recipeGet,
  itemCreate,
  effectGet,
} from '@lotr/content';
import { transmissionSendResponseToAccount } from '@lotr/transmission';
import { worldGetMapAndState } from '@lotr/world';
import { spellCanCast, spellCast } from './spellcast';
import { teleportSuccor } from './teleport';
import { calcTradeskillLevelForCharacter } from '@lotr/exp';
import { canUseItem } from '@lotr/shared';
import {
  inventoryGetItemsFromSackByName,
  inventoryRemoveItemsFromSackByUUID,
} from '@lotr/inventory';
import { messageSendSimple } from '@lotr/messages';
import { rngLootChooseWithReplacement } from '@lotr/rng';
import { effectAdd } from '@lotr/effects-engine';
import {
  characterRecalculateEverything,
  equipmentSlotSet,
} from '@lotr/equipment';

// try to break the item
export function itemBreakTry(
  player: ICharacter,
  item: ISimpleItem,
  source: ItemSlot,
): void {
  const { itemClass, useEffect } = itemPropertiesGet(item, [
    'itemClass',
    'useEffect',
  ]);

  if (useEffect && useEffect.uses && useEffect.uses !== 0) {
    // uses === -1 = permanent use
    if (useEffect.uses > 0) {
      item.mods.useEffect = cloneDeep(useEffect);
      item.mods.useEffect.uses = useEffect.uses - 1;

      // it broke, rip
      if (useEffect.uses - 1 <= 0) {
        equipmentSlotSet(player, source, undefined);
        messageSendSimple(
          player,
          `Your ${itemClass?.toLowerCase() || 'item'} has fizzled and turned to dust.`,
        );
        characterRecalculateEverything(player);
      }
    }
  }
}

export function itemBookUse(
  player: IPlayer,
  book: ISimpleItem,
  source: ItemSlot,
): void {
  const { bookCurrentPage, bookItemFilter } = itemPropertiesGet(book, [
    'bookCurrentPage',
    'bookItemFilter',
  ]);

  const page = bookCurrentPage ?? 0;

  if (bookItemFilter) {
    const pages = inventoryGetItemsFromSackByName(player, bookItemFilter);
    const removeItems: string[] = [];

    book.mods.bookPages = book.mods.bookPages || [];

    if (pages.length > 0) {
      pages.forEach((item) => {
        if (!itemIsOwnedBy(player, item)) return;

        const { bookPage, extendedDesc } = itemPropertiesGet(item, [
          'bookPage',
          'extendedDesc',
        ]);

        // if the item has a specific page and we don't have one, we set it
        if (isNumber(bookPage)) {
          const setPage: number = bookPage as number;

          if (!book.mods.bookPages![setPage]) {
            removeItems.push(item.uuid);
            book.mods.bookPages![setPage] = {
              id: item.name,
              text: extendedDesc ?? 'no description',
            };
          }

          // push it because the book is limitless
        } else {
          if (!book.mods.bookPages!.find((x) => x.id === item.name)) {
            removeItems.push(item.uuid);
            book.mods.bookPages!.push({
              id: item.name,
              text: extendedDesc ?? 'no description',
            });
          }
        }
      });

      if (removeItems.length > 0) {
        inventoryRemoveItemsFromSackByUUID(player, removeItems);
        messageSendSimple(
          player,
          `You've added ${removeItems.length} pages to the book.`,
        );
        return;
      }
    }
  }

  const bookPages = itemPropertyGet(book, 'bookPages');
  const readPage = (bookPages || [])[page];

  if (!readPage) {
    messageSendSimple(player, 'This book has no pages to read!');
    return;
  }

  const formattedChat: IDialogChatAction = {
    displayTitle: `Book (page ${page + 1}/${bookPages?.length ?? 0})`,
    message: readPage.text,
    displayItemName: book.name,
    options: [
      { text: 'Previous Page', action: `prevpage ${source}` },
      { text: 'Next Page', action: `nextpage ${source}` },
      { text: 'Close Book', action: 'noop' },
    ],
  };

  transmissionSendResponseToAccount(
    player.username,
    GameServerResponse.DialogChat,
    formattedChat,
  );
}

export function itemBoxUse(
  player: IPlayer,
  box: ISimpleItem,
  source: ItemSlot,
): void {
  if (!itemIsOwnedBy(player, box)) {
    messageSendSimple(player, "This box isn't yours to open!");
    return;
  }

  const { containedItems } = itemPropertiesGet(box, ['containedItems']);
  if (!containedItems || containedItems.length === 0) {
    equipmentSlotSet(player, source, undefined);
    messageSendSimple(player, 'The box was empty!');
    return;
  }

  const choice = rngLootChooseWithReplacement(containedItems, 1)[0];
  if (choice === 'none') {
    equipmentSlotSet(player, source, undefined);
    messageSendSimple(player, 'The box was empty! Better luck next time!');
    return;
  }

  const itemRef = itemCreate(choice!);
  equipmentSlotSet(player, source, itemRef);

  messageSendSimple(player, 'You got something out of the box!');
}

// try to actually use the item
export function itemUseTry(
  game: IServerGame,
  player: IPlayer,
  item: ISimpleItem,
  source: ItemSlot,
): boolean {
  if (!canUseItem(player, item, itemGet(item.name)!)) return false;

  const { itemClass, useEffect, ounces } = itemPropertiesGet(item, [
    'itemClass',
    'useEffect',
    'ounces',
  ]);

  if (useEffect && (useEffect.uses || (ounces && ounces !== 0))) {
    if (!effectGet(useEffect.name, `TTUI:USE:${item.name}`)!) {
      return false;
    }

    const { potency, extra, duration } = useEffect;
    const extraData = cloneDeep(extra || {}) as any;
    extraData.potency = potency;

    // an item with uses (ring, scroll) will cast instead of apply directly
    if (useEffect.uses) {
      spellCast(game, useEffect.name, player, player, {
        duration: duration ?? 10,
        potency,
        extra: extraData,
      });

      // an item without uses (and has ounces, such as bottles) will apply the effect directly
    } else {
      effectAdd(player, '', useEffect.name, {
        effect: { duration: duration ?? 10, extra: extraData },
      });
    }
  }

  itemBreakTry(player, item, source);

  if (itemClass === ItemClass.Book) {
    itemBookUse(player, item, source);
  }

  if (itemClass === ItemClass.Box) {
    itemBoxUse(player, item, source);
  }

  return true;
}

// try to use the item in the equipment slot for the player
export function itemUseInSlot(
  game: IServerGame,
  player: IPlayer,
  source: ItemSlot,
  tryEffect = true,
) {
  const item = player.items.equipment[source];
  if (!item) return;

  const map = worldGetMapAndState(player.map)?.map;
  if (!map) return;

  const { succorInfo, ounces, itemClass, trait, recipe } = itemPropertiesGet(
    item,
    ['succorInfo', 'ounces', 'itemClass', 'trait', 'recipe'],
  );

  if (succorInfo && !map.canSuccor(player)) {
    messageSendSimple(
      player,
      'You stop, unable to envision the place in your memory!',
    );
    return;
  }

  const canGetBenefits = itemCanGetBenefitsFrom(player, item);
  if (!canGetBenefits) {
    return messageSendSimple(player, 'You cannot use that item!');
  }
  if (tryEffect && !itemUseTry(game, player, item, source)) {
    return messageSendSimple(player, 'You cannot use that item like that!');
  }

  const isUsableScroll =
    item.name.includes('Rune Scroll') && itemClass === ItemClass.Scroll;
  if (trait && isUsableScroll) {
    if (player.learnedRunes.includes(item.name)) {
      return messageSendSimple(player, 'You already know that rune!');
    }

    if (
      trait.restrict &&
      trait.restrict.length > 0 &&
      !trait.restrict.includes(player.baseClass)
    ) {
      return messageSendSimple(player, 'You cannot learn that rune!');
    }

    player.learnedRunes.push(item.name);
    messageSendSimple(
      player,
      `You've learned the rune symbol to enhance "${trait?.name}"!`,
    );
  }

  const isUsableRecipe =
    item.name.includes('Recipe Book') && itemClass === ItemClass.Scroll;
  if (recipe && isUsableRecipe) {
    if (player.learnedRecipes.includes(recipe)) {
      return messageSendSimple(player, 'You already know that recipe!');
    }

    const recipeRef = recipeGet(recipe);
    if (!recipeRef) {
      return messageSendSimple(player, 'That recipe does not exist!');
    }

    const skill = calcTradeskillLevelForCharacter(player, recipeRef.recipeType);
    if (skill < recipeRef.requireSkill) {
      return messageSendSimple(
        player,
        `You are not skilled enough for that!
          You must be at least skill ${recipeRef.requireSkill} in ${recipeRef.recipeType} to learn this!`,
      );
    }

    player.learnedRecipes.push(recipe);
    messageSendSimple(player, `You've learned the recipe for "${recipe}"!`);
  }

  const totalOunces = ounces ?? 0;
  // negative ounces never run out
  let shouldRemove =
    totalOunces === 0 &&
    (itemClass === ItemClass.Bottle ||
      itemClass === ItemClass.Food ||
      isUsableScroll ||
      isUsableRecipe);

  // if it's an empty bottle currently, we just remove it
  if (itemClass === ItemClass.Bottle && totalOunces === 0) {
    shouldRemove = true;
    messageSendSimple(player, 'The bottle was empty.');

    // otherwise we take away an ounce, and if it's empty, we toss it
  } else if (totalOunces > 0) {
    item.mods.ounces = totalOunces - 1;
    if (item.mods.ounces <= 0) shouldRemove = true;
  }

  // remove if we got an empty one
  if (shouldRemove) {
    equipmentSlotSet(player, source, undefined);
  }

  // if we magically have succor info, we teleport
  if (succorInfo) {
    teleportSuccor(game, player, succorInfo);
  }
}

// try to break items that have a limited number of uses
export function itemLearnedSkillAbuse(
  character: ICharacter,
  spell: string,
): IItemEffect | undefined {
  if (character.learnedSpells[spell.toLowerCase()] !== LearnedSpell.FromItem) {
    return;
  }

  let foundItem!: ISimpleItem;
  let foundSlot!: ItemSlot;
  let foundEffect!: IItemEffect;

  Object.keys(character.items.equipment).forEach((slot) => {
    if (foundSlot || foundEffect || foundItem) return;

    const item = character.items.equipment[slot as ItemSlot];
    if (!item) return;

    const { useEffect, itemClass } = itemPropertiesGet(item, [
      'useEffect',
      'itemClass',
    ]);
    if (
      !useEffect ||
      useEffect.name.toLowerCase() !== spell.toLowerCase() ||
      itemClass === ItemClass.Bottle
    ) {
      return;
    }

    foundSlot = slot as ItemSlot;
    foundItem = item;
    foundEffect = useEffect;
  });

  // a cast that is about to be refused does not spend a use
  const canCast = !!foundEffect && spellCanCast(character, foundEffect.name);
  if (foundSlot && foundItem && canCast) {
    itemBreakTry(character, foundItem, foundSlot);
  }

  return foundEffect;
}
