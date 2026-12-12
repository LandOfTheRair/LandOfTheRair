import { discordChatSend, discordSystemBroadcast } from '@lotr/discord';
import type { ICharacter, IPlayer } from '@lotr/interfaces';
import { GameAction, GameServerResponse } from '@lotr/interfaces';
import { lobbyGetAccount } from '@lotr/lobby';
import { wsBroadcast } from '@lotr/transmission';

export function messageChatSend(
  from: string,
  message: string,
  fromDiscord = false,
  verified = false,
): void {
  message = message.trim();
  if (!message) return;

  const source =
    fromDiscord && from !== '★System' ? `${verified ? 'ᐎ' : ''}Discord` : '';

  wsBroadcast({
    action: GameAction.ChatAddMessage,
    timestamp: Date.now(),
    message,
    from,
    source,
  });

  wsBroadcast({
    type: GameServerResponse.Chat,
    timestamp: Date.now(),
    message,
    from,
    source,
  });

  if (!fromDiscord) {
    discordChatSend(from, message);
  }
}

export function messageSystemBroadcast(message: string): void {
  messageChatSend('★System', message, true);
  discordSystemBroadcast(message);
}

export function messageChatBroadcast(
  player: ICharacter,
  message: string,
): void {
  const account = lobbyGetAccount((player as IPlayer).username);
  if (!account) return;

  const username = (player as IPlayer).username;

  messageChatSend(username, message);
}
