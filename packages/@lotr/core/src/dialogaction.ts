import { addStatistic } from '@lotr/characters';
import { settingGameGet } from '@lotr/content';
import type { IDialogAction, INPC, IPlayer } from '@lotr/interfaces';
import {
  DialogActionType,
  Hostility,
  MessageType,
  MonsterClass,
  TrackedStatistic,
} from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { messageSendLogToPlayer } from '@lotr/messages';
import { visibilityCanSeeThroughStealthOf } from '@lotr/visibility';
import { sample } from 'lodash';
import {
  dialogActionAddItemUpgradeHandle,
  dialogActionChatHandle,
  dialogActionCheckAnyHostilesNearbyHandle,
  dialogActionCheckDailyQuestHandle,
  dialogActionCheckEffectHandle,
  dialogActionCheckHolidayHandle,
  dialogActionCheckItemHandle,
  dialogActionCheckLevelHandle,
  dialogActionCheckNoItemHandle,
  dialogActionCheckNPCHandle,
  dialogActionCheckQuestHandle,
  dialogActionDropItemsHandle,
  dialogActionGiveCurrencyHandle,
  dialogActionGiveDailyQuestHandle,
  dialogActionGiveEffectHandle,
  dialogActionGiveItemHandle,
  dialogActionGiveQuestHandle,
  dialogActionGiveSelfEffectHandle,
  dialogActionGrantAchievementHandle,
  dialogActionHasQuestHandle,
  dialogActionItemCanUpgradeHandle,
  dialogActionKillSelfSilentlyHandle,
  dialogActionMergeGiveItemHandle,
  dialogActionModifyItemHandle,
  dialogActionTakeItemHandle,
  dialogActionUpdateQuestHandle,
} from './dialogactions';
import type { IActionResult } from './dialogactions/result';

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
