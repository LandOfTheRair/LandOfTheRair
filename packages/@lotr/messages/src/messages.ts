import type {
  ICharacter,
  IPlayer,
  MessageInfo,
  MessageVFX,
  SoundEffect,
} from '@lotr/interfaces';
import { GameAction, GameServerResponse, MessageType } from '@lotr/interfaces';
import { lobbyGetAccount } from '@lotr/lobby';
import {
  transmissionResponseSendPlayer,
  transmissionSendResponseToAccount,
} from '@lotr/transmission';
import {
  visibilityCanSee,
  visibilityCanSeeThroughStealthOf,
} from '@lotr/visibility';
import {
  worldCharacterGet,
  worldGetMapAndState,
  worldPlayersInMap,
} from '@lotr/world';

export function messageFormat(
  target: ICharacter,
  message: string,
  formatArgs: any[],
): string {
  if (!formatArgs.length) return message;

  return [...formatArgs].reduce((str, c: ICharacter, idx) => {
    if (!c) return str.replace(new RegExp(`%${idx}`), 'somebody');

    let name = c.name;

    if (
      !visibilityCanSee(target, c.x - target.x, c.y - target.y) ||
      !visibilityCanSeeThroughStealthOf(target, c)
    ) {
      name = 'somebody';
    }
    if (target === c) name = 'yourself';
    return str.replace(new RegExp(`%${idx}`), name);
  }, message);
}

export function messagePlaySoundForPlayer(
  player: IPlayer,
  sfx: string,
  messageCategories: MessageType[],
): void {
  transmissionResponseSendPlayer(player, GameServerResponse.PlaySFX, {
    sfx,
    sfxTypes: messageCategories,
  });
}

export function messageSendLogToPlayer(
  charOrUUID: ICharacter | string,
  { message, sfx, from, setTarget, overrideIfOnly, logInfo }: MessageInfo,
  messageTypes: MessageType[] = [MessageType.Miscellaneous],
  formatArgs: ICharacter[] = [],
): void {
  let uuid = (charOrUUID as ICharacter).uuid;
  if (!uuid) uuid = charOrUUID as string;

  const ref = worldCharacterGet(uuid);
  if (!ref) return;

  if (ref.takenOverBy) {
    messageSendLogToPlayer(
      ref.takenOverBy,
      {
        message: `[as **${ref.name}**] ${message}`,
        sfx,
        from,
        setTarget,
        overrideIfOnly,
        logInfo,
      },
      messageTypes,
      formatArgs,
    );
  }

  if (ref.takingOver && !message.includes('[as')) {
    messageTypes.push(MessageType.Muted);
  }

  const account = lobbyGetAccount((ref as IPlayer).username);
  if (!account) return;

  if (from) message = `**${from}**: ${message}`;

  let sendMessage = message;
  if (formatArgs.length > 0) {
    sendMessage = messageFormat(ref, sendMessage, formatArgs);
  }

  if (sfx) messagePlaySoundForPlayer(ref as IPlayer, sfx, messageTypes);

  transmissionSendResponseToAccount(
    (ref as IPlayer).username,
    GameServerResponse.GameLog,
    {
      type: GameServerResponse.GameLog,
      messageTypes,
      message: sendMessage,
      sfx,
      setTarget,
      overrideIfOnly,
      logInfo,
    },
  );
}

export function messageSendLogToRadius(
  character: ICharacter | { x: number; y: number; map: string },
  radius: number,
  {
    message,
    sfx,
    vfx,
    vfxTiles,
    vfxTimeout,
    from,
    setTarget,
    except,
  }: MessageInfo,
  messageTypes: MessageType[] = [MessageType.Miscellaneous],
  formatArgs: ICharacter[] = [],
): void {
  if (from) message = `**${from}**: ${message}`;

  const state = worldGetMapAndState(character.map)?.state;
  if (!state) return;

  const allPlayers = state.getAllPlayersInRange(character, radius);

  allPlayers.forEach((checkPlayer) => {
    const account = lobbyGetAccount((checkPlayer as IPlayer).username);
    if (!account) return;

    if (except && except.includes(checkPlayer.uuid)) return;

    let sendMessage = message;
    if (formatArgs.length > 0) {
      sendMessage = messageFormat(checkPlayer, sendMessage, formatArgs);
    }

    if (sfx) {
      messagePlaySoundForPlayer(checkPlayer as IPlayer, sfx, messageTypes);
    }

    transmissionSendResponseToAccount(
      (checkPlayer as IPlayer).username,
      GameServerResponse.GameLog,
      {
        type: GameServerResponse.GameLog,
        messageTypes,
        message: sendMessage,
        sfx,
        vfx,
        vfxTiles,
        vfxTimeout,
        setTarget,
      },
    );
  });
}

export function messageSendVFXToRadius(
  character: ICharacter | { x: number; y: number; map: string },
  radius: number,
  { vfx, vfxTiles, vfxTimeout }: MessageVFX,
): void {
  const state = worldGetMapAndState(character.map)?.state;
  if (!state) return;

  const allPlayers = state.getAllPlayersInRange(character, radius);

  allPlayers.forEach((checkPlayer) => {
    const account = lobbyGetAccount((checkPlayer as IPlayer).username);
    if (!account) return;

    transmissionSendResponseToAccount(
      (checkPlayer as IPlayer).username,
      GameServerResponse.GameLog,
      {
        type: GameServerResponse.GameLog,
        vfx,
        vfxTiles,
        vfxTimeout,
      },
    );
  });
}

export function messageSendSimple(
  character: ICharacter,
  message: string,
  sfx?: SoundEffect,
): void {
  messageSendLogToPlayer(character, { message, sfx });
}

export function messageSendPrivate(
  from: ICharacter,
  to: ICharacter,
  message: string,
): void {
  messageSendLogToPlayer(to, { message: `from **${from.name}**: ${message}` }, [
    MessageType.Private,
    MessageType.PlayerChat,
  ]);
  messageSendLogToPlayer(from, { message: `to **${to.name}**: ${message}` }, [
    MessageType.Private,
    MessageType.PlayerChat,
  ]);
}

export function messageSendBannerToPlayer(
  player: ICharacter,
  msgInfo: MessageInfo,
): void {
  messageSendLogToPlayer(player, msgInfo, [MessageType.Banner]);
}

export function messageSendToMap(map: string, msgInfo: MessageInfo): void {
  worldPlayersInMap(map).forEach((char) => {
    messageSendLogToPlayer(char, msgInfo);
  });
}

export function messageSendBannerToMap(
  map: string,
  msgInfo: MessageInfo,
): void {
  worldPlayersInMap(map).forEach((char) => {
    messageSendBannerToPlayer(char, msgInfo);
  });
}

export function messageSendBannerAndChatToMap(
  map: string,
  msgInfo: MessageInfo,
): void {
  messageSendBannerToMap(map, msgInfo);
  messageSendToMap(map, msgInfo);
}

export function messageGetSystemObject(message: string) {
  return {
    action: GameAction.ChatAddMessage,
    timestamp: Date.now(),
    from: '★System',
    message,
  };
}
