import type { IServerGame } from '@lotr/interfaces';
import { GameServerEvent } from '@lotr/interfaces';

import { consoleError } from '@lotr/logger';
import {
  attemptsPrune,
  attemptTry,
  cleanMessage,
  type AttemptLog,
} from '@lotr/shared';
import { ServerAction } from '../../models/ServerAction';
import { messageGetSystemObject, messageChatSend } from '@lotr/messages';

const MAX_MESSAGES = 5;
const WINDOW_MS = 5000;

const recentMessages: AttemptLog = new Map();

export class ChatAction extends ServerAction {
  override type = GameServerEvent.Chat;
  override requiredKeys = ['content'];

  override async act(game: IServerGame, { emit }, data) {
    if (data.account.isMuted || data.account.isBanned) {
      emit(
        messageGetSystemObject(
          'You are not able to chat at this time. Contact a GM or email help@rair.land if you believe this is in error.',
        ),
      );

      return {};
    }

    const now = Date.now();
    attemptsPrune(recentMessages, now);

    if (
      !attemptTry(recentMessages, data.username, MAX_MESSAGES, WINDOW_MS, now)
    ) {
      emit(messageGetSystemObject('You are chatting too fast.'));
      return {};
    }

    data.content = cleanMessage(data.content);

    // try to do a slash command before running the chat message
    if (data.content.startsWith('/')) {
      const cmd = data.content.split(' ')[0];
      if (game.lobbyManager.hasCommand(cmd)) {
        if (data.account.isGameMaster) {
          const res = await game.lobbyManager.doCommand(
            cmd,
            data.content,
            emit,
          );
          if (!res) {
            const syntax = game.lobbyManager.getCommandSyntax(cmd);
            emit(messageGetSystemObject(`Invalid usage. Syntax: ${syntax}`));
          }
        } else {
          emit(messageGetSystemObject('Only GMs can use slash commands.'));
        }
      } else {
        emit(messageGetSystemObject('That slash command does not exist.'));
      }

      return {};
    }

    try {
      messageChatSend(data.username, data.content);
    } catch (e) {
      consoleError('ChatAction', e as Error);
      return {
        message:
          'Could not send chat message? Try again, or if this persists contact a GM.',
      };
    }

    return {};
  }
}
