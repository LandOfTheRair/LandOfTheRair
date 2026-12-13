/* eslint-disable brace-style */
import { hasEffect } from '@lotr/effects';
import { get, sample, template, uniq } from 'lodash';

import type {
  IDialogAction,
  IDialogAddItemUpgradeAction,
  IDialogChatAction,
  IDialogChatActionOption,
  IDialogChatRequirement,
  IDialogCheckDailyQuestAction,
  IDialogCheckEffectAction,
  IDialogCheckHolidayAction,
  IDialogCheckItemAction,
  IDialogCheckItemCanUpgradeAction,
  IDialogCheckLevelAction,
  IDialogCheckNearbyHostilesAction,
  IDialogCheckNoItemAction,
  IDialogCheckNPCsAndDropItemsAction,
  IDialogCheckQuestAction,
  IDialogGiveCurrencyAction,
  IDialogGiveDailyQuestAction,
  IDialogGiveEffectAction,
  IDialogGiveItemAction,
  IDialogGiveQuestAction,
  IDialogGiveSelfEffectAction,
  IDialogHasQuestAction,
  IDialogModifyItemAction,
  IDialogTakeItemAction,
  IDialogUpdateQuestAction,
  IDropItemsAction,
  IGrantAchievementAction,
  IKillSelfSilentlyAction,
  INPC,
  IPlayer,
  ISimpleItem,
  ItemSlot,
  Stat,
} from '@lotr/interfaces';
import {
  DialogActionType,
  Direction,
  GameServerResponse,
  Hostility,
  MessageType,
  MonsterClass,
  TrackedStatistic,
} from '@lotr/interfaces';
import type { Player } from '@lotr/db';

import {
  addStatistic,
  getStat,
  playerGetCurrentDaily,
  achievementEarn,
} from '@lotr/characters';
import {
  questHas,
  questCanStart,
  questStart,
  questIsComplete,
  questProgressGet,
  questMessageFormat,
  questComplete,
} from '@lotr/quests';
import {
  dailyQuestCanDo,
  isHoliday,
  itemCanBeUpgraded,
  itemIsOwnedBy,
  itemPropertyGet,
  questGet,
  settingGameGet,
  itemCreate,
  itemUpgrade,
} from '@lotr/content';
import { transmissionSendResponseToAccount } from '@lotr/transmission';
import { worldMapStateGetForCharacter } from '@lotr/world';
import { npcDie, npcDieFake } from './npcdeath';
import { gainCurrency } from '@lotr/currency';
import { consoleError } from '@lotr/logger';
import { distanceFrom } from '@lotr/shared';
import { visibilityCanSeeThroughStealthOf } from '@lotr/visibility';
import { inventoryRemoveItemsFromSackByUUID } from '@lotr/inventory';
import { messageSendLogToPlayer, messageSendLogToRadius } from '@lotr/messages';
import { effectAdd } from '@lotr/effects-engine';
import { equipmentSlotSet } from '@lotr/equipment';

interface IActionResult {
  messages: string[];
  shouldContinue: boolean;
}

function dialogActionDefaultMessageGet(npc: INPC) {
  if (npc.hostility === Hostility.Always) {
    const hostileMessages = settingGameGet('npc', 'messages.hostile') ?? [
      'Die!',
      'Begone!',
      'Leave this place!',
    ];

    return sample(hostileMessages);
  }

  if (npc.monsterClass === MonsterClass.Beast) {
    const defaultBeastMessages = settingGameGet('npc', 'messages.beast') ?? [
      '_growl_',
      '_snarl_',
    ];

    return sample(defaultBeastMessages);
  }

  const defaultMessages = settingGameGet('npc', 'messages.friendly') ?? [
    'Hmm?',
    'What do you mean?',
    'Hello, are you looking for me?',
    'What do you want with me?',
    'Did you mean to say something else?',
    'What did you just call me?',
    'Can you get to the point of the matter?',
    "I'm very busy, can you hurry it up?",
    'Can you be more clear?',
  ];

  return sample(defaultMessages);
}

// check if the player meets the requirement for the dialog option
function dialogActionRequirementMeets(
  player: IPlayer,
  requirement: IDialogChatRequirement,
): boolean {
  if (requirement.stat && requirement.statValue) {
    const stat = getStat(player, requirement.stat as Stat);
    if (stat < requirement.statValue) return false;
  }

  if (requirement.holiday) {
    return isHoliday(requirement.holiday);
  }

  return true;
}

export async function dialogCommandHandle(
  player: IPlayer,
  npc: INPC,
  command: string,
  callbacks: unknown,
): Promise<void> {
  if (!visibilityCanSeeThroughStealthOf(npc, player)) {
    messageSendLogToPlayer(
      player,
      { message: 'Where is that voice coming from?', from: npc.name },
      [MessageType.NPCChatter],
    );
    return;
  }

  if (command === 'hello') {
    addStatistic(player, TrackedStatistic.NPCsGreeted);
  }

  const messages =
    (await (npc as any).dialogParser.parse(command, { player, callbacks })) ||
    [];
  if ((messages || []).length === 0) {
    messages.push(dialogActionDefaultMessageGet(npc));
  }

  (messages || []).forEach((message: string) => {
    messageSendLogToPlayer(player, { message, from: npc.name }, [
      MessageType.NPCChatter,
    ]);
  });
}

export function dialogActionHandle(
  action: IDialogAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  /* eslint-disable @typescript-eslint/no-use-before-define */
  const actions: Record<
    DialogActionType,
    (act: never, npc: INPC, player: IPlayer) => IActionResult
  > = {
    [DialogActionType.Chat]: dialogActionChatHandle,
    [DialogActionType.CheckItem]: dialogActionCheckItemHandle,
    [DialogActionType.CheckNoItem]: dialogActionCheckNoItemHandle,
    [DialogActionType.TakeItem]: dialogActionTakeItemHandle,
    [DialogActionType.GiveItem]: dialogActionGiveItemHandle,
    [DialogActionType.MergeAndGiveItem]: dialogActionMergeGiveItemHandle,
    [DialogActionType.ModifyItem]: dialogActionModifyItemHandle,
    [DialogActionType.CheckItemCanUpgrade]: dialogActionItemCanUpgradeHandle,
    [DialogActionType.AddUpgradeItem]: dialogActionAddItemUpgradeHandle,
    [DialogActionType.GiveEffect]: dialogActionGiveEffectHandle,
    [DialogActionType.GiveSelfEffect]: dialogActionGiveSelfEffectHandle,
    [DialogActionType.CheckEffect]: dialogActionCheckEffectHandle,
    [DialogActionType.GiveCurrency]: dialogActionGiveCurrencyHandle,
    [DialogActionType.CheckQuest]: dialogActionCheckQuestHandle,
    [DialogActionType.HasQuest]: dialogActionHasQuestHandle,
    [DialogActionType.UpdateQuest]: dialogActionUpdateQuestHandle,
    [DialogActionType.CheckHoliday]: dialogActionCheckHolidayHandle,
    [DialogActionType.CheckDailyQuest]: dialogActionCheckDailyQuestHandle,
    [DialogActionType.GiveQuest]: dialogActionGiveQuestHandle,
    [DialogActionType.GiveDailyQuest]: dialogActionGiveDailyQuestHandle,
    [DialogActionType.CheckLevel]: dialogActionCheckLevelHandle,
    [DialogActionType.CheckNPCsAndDropItems]: dialogActionCheckNPCHandle,
    [DialogActionType.CheckAnyHostilesNearby]:
      dialogActionCheckAnyHostilesNearbyHandle,
    [DialogActionType.KillSelfSilently]: dialogActionKillSelfSilentlyHandle,
    [DialogActionType.DropItems]: dialogActionDropItemsHandle,
    [DialogActionType.GrantAchievement]: dialogActionGrantAchievementHandle,
  };
  /* eslint-enable @typescript-eslint/no-use-before-define */
  if (!actions[action.type]) {
    consoleError(
      `[Dialog:HandleAction]`,
      new Error(
        `Could not find action ${action.type} on NPC ${npc.npcId || npc.name}.`,
      ),
    );
    return { messages: [], shouldContinue: false };
  }

  return actions[action.type](action as never, npc, player);
}

// DO a generic chat w/ modal
function dialogActionChatHandle(
  action: IDialogChatAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const formattedChat: IDialogChatAction = {
    message: template(action.message)(player),
    displayTitle: npc.name,
    displayNPCName: npc.name,
    displayNPCSprite: npc.sprite,
    displayNPCUUID: npc.uuid,
    options: (action.options || [])
      .map((x) => {
        if (
          x.requirement &&
          !dialogActionRequirementMeets(player, x.requirement)
        ) {
          return null;
        }

        return {
          text: template(x.text)(player),
          action: x.action,
        };
      })
      .filter(Boolean) as IDialogChatActionOption[],
  };

  transmissionSendResponseToAccount(
    player.username,
    GameServerResponse.DialogChat,
    formattedChat,
  );

  return { messages: [formattedChat.message], shouldContinue: true };
}

// CHECK if any hostiles are nearby
function dialogActionCheckAnyHostilesNearbyHandle(
  action: IDialogCheckNearbyHostilesAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { range, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed =
    worldMapStateGetForCharacter(npc)?.getAllHostilesInRange(npc, range ?? 4)
      .length === 0;

  const actions = (didSucceed ? checkPassActions : checkFailActions) ?? [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// CHECK the current holiday
function dialogActionCheckHolidayHandle(
  action: IDialogCheckHolidayAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { holiday, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = isHoliday(holiday);

  const actions = (didSucceed ? checkPassActions : checkFailActions) || [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// CHECK the player level
function dialogActionCheckLevelHandle(
  action: IDialogCheckLevelAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { level, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = player.level >= level;

  const actions = (didSucceed ? checkPassActions : checkFailActions) || [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// CHECK the item(s) the player is holding
function dialogActionCheckItemHandle(
  action: IDialogCheckItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const {
    slot,
    item,
    fromHands,
    checkProperty,
    checkValue,
    checkPassActions,
    checkFailActions,
  } = action;

  const retMessages: string[] = [];

  let didSucceed = false;

  const { name } = item;
  const formattedName = template(name)(player);

  const matches = (itemName: string) =>
    item.exact ? itemName === formattedName : itemName.includes(formattedName);

  // check name, check property if set
  const meetsCheck = (checkItem: ISimpleItem) => {
    if (!matches(checkItem.name)) return false;
    if (checkProperty) {
      const value = get(checkItem, checkProperty);
      if (value !== checkValue) return false;
    }

    return true;
  };

  // if we check hands
  if (fromHands) {
    (slot || []).forEach((checkSlot) => {
      if (didSucceed) return;

      const slotItem = player.items.equipment[checkSlot as ItemSlot];
      if (!slotItem) return;

      if (!meetsCheck(slotItem)) return;
      if (!itemIsOwnedBy(player, slotItem)) {
        retMessages.push('Hey! You need to bring me an item owned by you.');
        return;
      }

      didSucceed = true;
    });
  }

  // we do something different to take from sack
  if ((slot || [])[0] === 'sack') {
    const matchingItems = player.items.sack.items.filter(
      (x) => meetsCheck(x) && itemIsOwnedBy(player, x),
    );
    if (matchingItems.length >= (item.amount ?? 1)) {
      didSucceed = true;
    }
  }

  const actions = (didSucceed ? checkPassActions : checkFailActions) ?? [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// CHECK for nearby npcs and drop items
function dialogActionCheckNPCHandle(
  action: IDialogCheckNPCsAndDropItemsAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { npcs, item, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  let npcCount = 0;
  const npcsInView =
    worldMapStateGetForCharacter(npc)?.getAllInRange(npc, 4, [], false) ?? [];
  npcsInView.forEach((npcRef) => {
    const npcId = (npcRef as INPC).npcId;
    if (!npcs.includes(npcId)) return;

    npcCount++;
    npcRef.hp.current = -1;
    npcRef.dir = Direction.Center;
    npcDie(npcRef as INPC);
  });

  const didSucceed = npcCount > 0;

  if (didSucceed) {
    const items: ISimpleItem[] = [];
    for (let i = 0; i < npcCount; i++) {
      const itemRef = itemCreate(item);
      items.push(itemRef);
    }

    worldMapStateGetForCharacter(npc)?.addItemsToGround(npc.x, npc.y, items);
  }

  const actions = (didSucceed ? checkPassActions : checkFailActions) ?? [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// CHECK for no item in player hand
function dialogActionCheckNoItemHandle(
  action: IDialogCheckNoItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, fromHands, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  let didSucceed = false;

  // if we check hands
  if (fromHands) {
    (slot || []).forEach((checkSlot) => {
      if (didSucceed) return;

      const slotItem = player.items.equipment[checkSlot];
      if (slotItem) return;

      didSucceed = true;
    });
  }

  const actions = (didSucceed ? checkPassActions : checkFailActions) ?? [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// TAKE an item from the player
function dialogActionTakeItemHandle(
  action: IDialogTakeItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, item } = action;

  const messages: string[] = [];

  let didSucceed = false;
  const formattedName = template(item.name)(player);

  const matches = (itemName: string) =>
    item.exact ? itemName === formattedName : itemName.includes(formattedName);

  (slot || []).forEach((checkSlot) => {
    if (didSucceed) return;

    // we do something different to take from sack
    if (checkSlot === 'sack') {
      const matchingItems = player.items.sack.items.filter(
        (x) => matches(x.name) && itemIsOwnedBy(player, x),
      );
      const itemUUIDS = matchingItems
        .slice(0, item.amount ?? 1)
        .map((x) => x.uuid);
      inventoryRemoveItemsFromSackByUUID(player, itemUUIDS);
      didSucceed = true;
      return;
    }

    const slotItem = player.items.equipment[checkSlot];
    if (!slotItem) return;

    if (!matches(slotItem.name)) return;
    if (!itemIsOwnedBy(player, slotItem)) {
      messages.push('Hey! You need to bring me an item owned by you.');
      return;
    }

    equipmentSlotSet(player, checkSlot as ItemSlot, undefined);

    didSucceed = true;
  });

  return { messages, shouldContinue: didSucceed };
}

// MODIFY an item held by the player
function dialogActionModifyItemHandle(
  action: IDialogModifyItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, mods } = action;

  let didSucceed = false;

  (slot || []).forEach((checkSlot) => {
    if (didSucceed) return;

    const slotItem = player.items.equipment[checkSlot];
    if (!slotItem) return;

    Object.assign(slotItem.mods, mods);

    didSucceed = true;
  });

  return { messages: [], shouldContinue: didSucceed };
}

// GIVE an item to the player
function dialogActionGiveItemHandle(
  action: IDialogGiveItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, item } = action;

  let didSucceed = false;

  (slot || []).forEach((checkSlot) => {
    if (didSucceed) return;

    const slotItem = player.items.equipment[checkSlot];
    if (slotItem) return;

    const simpleItem = itemCreate(template(item.name)(player));
    equipmentSlotSet(player, checkSlot as ItemSlot, simpleItem);

    didSucceed = true;
  });

  return { messages: [], shouldContinue: didSucceed };
}

// DROP an item on the ground
function dialogActionDropItemsHandle(
  action: IDropItemsAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { item, amount } = action;

  const items = Array(amount ?? 1)
    .fill(null)
    .map((x) => itemCreate(item));
  worldMapStateGetForCharacter(npc)?.addItemsToGround(npc.x, npc.y, items);

  return { messages: [], shouldContinue: true };
}

// KILL self, silently, as if moving to another location
function dialogActionKillSelfSilentlyHandle(
  action: IKillSelfSilentlyAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  let returnMessage = 'Bye!';

  const { leaveMessage } = action;
  if (leaveMessage) {
    returnMessage = template(leaveMessage)(player);
    messageSendLogToRadius(npc, 4, {
      from: npc.name,
      message: returnMessage,
      except: [player.uuid],
    });
  }

  npcDieFake(npc);

  return { messages: [returnMessage], shouldContinue: true };
}

// GIVE an item to the player after merging the stats with their existing item
function dialogActionMergeGiveItemHandle(
  action: IDialogGiveItemAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, item } = action;

  let didSucceed = false;

  (slot || []).forEach((checkSlot) => {
    if (didSucceed) return;

    const slotItem = player.items.equipment[checkSlot];
    if (!slotItem) return;

    const simpleItem = itemCreate(template(item.name)(player));
    equipmentSlotSet(player, checkSlot as ItemSlot, simpleItem);

    const oldStats = itemPropertyGet(slotItem, 'stats');

    simpleItem.mods.stats = oldStats;

    didSucceed = true;
  });

  return { messages: [], shouldContinue: didSucceed };
}

// CHECK if an item can be upgraded
function dialogActionItemCanUpgradeHandle(
  action: IDialogCheckItemCanUpgradeAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, upgrade, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const checkItem = player.items.equipment[slot];
  let didSucceed =
    checkItem &&
    itemIsOwnedBy(player, checkItem) &&
    itemCanBeUpgraded(checkItem);
  if (upgrade && checkItem?.mods.upgrades?.includes(upgrade)) {
    didSucceed = false;
  }

  const actions = (didSucceed ? checkPassActions : checkFailActions) || [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// CHECK if a player has a quest
function dialogActionHasQuestHandle(
  action: IDialogHasQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { quest, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = questHas(player, quest);

  const actions = (didSucceed ? checkPassActions : checkFailActions) || [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// CHECK if a player has an effect
function dialogActionCheckEffectHandle(
  action: IDialogCheckEffectAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { effect, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

  const didSucceed = hasEffect(player, effect);

  const actions = (didSucceed ? checkPassActions : checkFailActions) || [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}

// GIVE an upgrade to a particular item
function dialogActionAddItemUpgradeHandle(
  action: IDialogAddItemUpgradeAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { slot, upgrade } = action;
  const checkItem = player.items.equipment[slot];
  if (!checkItem) {
    return { messages: ['Nothing to upgrade?'], shouldContinue: false };
  }

  itemUpgrade(checkItem, template(upgrade)(player));

  return { messages: [], shouldContinue: true };
}

// GIVE an effect to the player
function dialogActionGiveEffectHandle(
  action: IDialogGiveEffectAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { effect, duration, potency } = action;

  effectAdd(player, npc, effect, {
    effect: { duration, extra: { potency } },
  });

  return { messages: [], shouldContinue: true };
}

// GIVE an effect to the NPC talking to the player
function dialogActionGiveSelfEffectHandle(
  action: IDialogGiveSelfEffectAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { effect, duration, potency } = action;

  effectAdd(npc, player, effect, {
    effect: { duration, extra: { potency } },
  });

  return { messages: [], shouldContinue: true };
}

// GIVE currency to the player
function dialogActionGiveCurrencyHandle(
  action: IDialogGiveCurrencyAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { currency, amount } = action;

  gainCurrency(player, amount, currency);

  messageSendLogToPlayer(player, {
    message: `${npc.name} hands you ${amount} ${currency}!`,
  });

  return { messages: [], shouldContinue: true };
}

// CHECK if the player has a quest complete (and complete it if they do)
function dialogActionCheckDailyQuestHandle(
  action: IDialogCheckDailyQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quests, npc: npcName } = action;

  if (!dailyQuestCanDo(player, npcName)) {
    return {
      messages: [
        "Thanks, but you've done all you can today. Come back tomorrow - I'm sure there'll be work for you.",
      ],
      shouldContinue: false,
    };
  }

  const questTodayIndex = playerGetCurrentDaily(player) % quests.length;
  const quest = quests[questTodayIndex]!;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:CheckDailyQuest',
      new Error(`Quest ${quest} does not exist.`),
    );
    return {
      messages: ['That quest does not exist at this time.'],
      shouldContinue: true,
    };
  }

  // if we don't have the quest, we skip - dialog continues
  if (!questHas(player, quest)) {
    return { messages: [], shouldContinue: true };
  }

  // if we have the quest and it's complete, we send completion, and give rewards
  if (questIsComplete(player, quest)) {
    const compMsg = questMessageFormat(
      player,
      quest,
      questRef.messages.complete || `You've completed the quest "${quest}".`,
    );
    questComplete(player, quest, npcName);

    return { messages: [compMsg], shouldContinue: false };
  }

  // should continue is false if we have the quest and it's incomplete
  // check if quest not complete, if not, send incomplete message
  // if complete, do complete

  return {
    messages: [
      questMessageFormat(
        player,
        quest,
        questRef.messages.incomplete || "You're not done with this quest yet.",
      ),
    ],
    shouldContinue: false,
  };
}

// CHECK if the player has a quest complete (and complete it if they do)
function dialogActionCheckQuestHandle(
  action: IDialogCheckQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quest, questCompleteActions } = action;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:CheckQuest',
      new Error(`Quest ${quest} does not exist.`),
    );
    return {
      messages: ['That quest does not exist at this time.'],
      shouldContinue: true,
    };
  }

  // if we don't have the quest, we skip - dialog continues
  if (!questHas(player, quest)) {
    return { messages: [], shouldContinue: true };
  }

  // if we have the quest and it's complete, we send completion, and give rewards
  if (questIsComplete(player, quest)) {
    const compMsg = questMessageFormat(
      player,
      quest,
      questRef.messages.complete || `You've completed the quest "${quest}".`,
    );
    questComplete(player, quest);

    const retMessages: string[] = [];
    const actions = questCompleteActions ?? [];
    for (const subAction of actions) {
      const { messages, shouldContinue } = dialogActionHandle(
        subAction,
        npc,
        player,
      );
      retMessages.push(...messages);

      if (!shouldContinue) {
        return { messages: retMessages, shouldContinue: false };
      }
    }

    return { messages: [compMsg], shouldContinue: false };
  }

  // should continue is false if we have the quest and it's incomplete
  // check if quest not complete, if not, send incomplete message
  // if complete, do complete

  return {
    messages: [
      questMessageFormat(
        player,
        quest,
        questRef.messages.incomplete || "You're not done with this quest yet.",
      ),
    ],
    shouldContinue: false,
  };
}

// UPDATE the quest for the player
function dialogActionUpdateQuestHandle(
  action: IDialogUpdateQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quest, arrayItem } = action;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:CheckQuest',
      new Error(`Quest ${quest} does not exist.`),
    );
    return {
      messages: ['That quest does not exist at this time.'],
      shouldContinue: true,
    };
  }

  // if we don't have the quest, we skip - dialog continues
  if (!questHas(player, quest)) {
    return { messages: [], shouldContinue: true };
  }

  if (arrayItem) {
    const questData = questProgressGet(player, quest);
    questData.items ??= [];

    questData.items.push(arrayItem);
    questData.items = uniq(questData.items);
  }

  return { messages: [], shouldContinue: true };
}

// GIVE the player a daily quest
function dialogActionGiveDailyQuestHandle(
  action: IDialogGiveDailyQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quests } = action;

  const questTodayIndex = playerGetCurrentDaily(player) % quests.length;
  const quest = quests[questTodayIndex]!;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:GiveDailyQuest',
      new Error(`Quest ${quest} does not exist.`),
    );
    return {
      messages: ['That quest does not exist at this time.'],
      shouldContinue: true,
    };
  }

  if (!questCanStart(player, quest)) {
    return {
      messages: [
        questMessageFormat(
          player,
          quest,
          questRef.messages.permComplete || 'You already completed that quest!',
        ),
      ],
      shouldContinue: false,
    };
  }

  if (questHas(player, quest)) {
    return {
      messages: [
        questMessageFormat(
          player,
          quest,
          questRef.messages.alreadyHas || 'You are already on that quest!',
        ),
      ],
      shouldContinue: true,
    };
  }

  questStart(player, quest);

  return {
    messages: [`You've accepted the quest "${quest}".`],
    shouldContinue: true,
  };
}

// GIVE the player a quest
function dialogActionGiveQuestHandle(
  action: IDialogGiveQuestAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const maxDistance = action.maxDistance ?? 3;
  if (distanceFrom(player, npc) > maxDistance) {
    return { messages: ['Please come closer.'], shouldContinue: false };
  }

  const { quest } = action;
  const questRef = questGet(quest);

  if (!questRef) {
    consoleError(
      'DialogActionHelper:GiveQuest',
      new Error(`Quest ${quest} does not exist.`),
    );
    return {
      messages: ['That quest does not exist at this time.'],
      shouldContinue: true,
    };
  }

  if (!questCanStart(player, quest)) {
    return {
      messages: [
        questMessageFormat(
          player,
          quest,
          questRef.messages.permComplete || 'You already completed that quest!',
        ),
      ],
      shouldContinue: false,
    };
  }

  if (questHas(player, quest)) {
    return {
      messages: [
        questMessageFormat(
          player,
          quest,
          questRef.messages.alreadyHas || 'You are already on that quest!',
        ),
      ],
      shouldContinue: true,
    };
  }

  questStart(player, quest);

  return {
    messages: [`You've accepted the quest "${quest}".`],
    shouldContinue: true,
  };
}

// GIVE the player an achievement
function dialogActionGrantAchievementHandle(
  action: IGrantAchievementAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { achievementName } = action;

  achievementEarn(player as Player, achievementName);

  return { messages: [], shouldContinue: true };
}
