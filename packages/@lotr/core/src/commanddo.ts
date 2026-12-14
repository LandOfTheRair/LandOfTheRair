import { isObject, isString } from 'lodash';

import { canAct, isDead } from '@lotr/characters';
import type { ICharacter, IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { consoleLog } from '@lotr/logger';
import { messageSendLogToPlayer } from '@lotr/messages';
import { commandRegistryGet, commandRegistryNames } from './commandregistry';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const didYouMean = require('didyoumean2').default;

function commandArgsParse(args: string): string[] {
  return (args || '').split(' ');
}

// do the command for the player
export async function commandDo(
  player: IPlayer,
  data: { command: string; args?: unknown },
  callbacks: IMacroCommandArgs['callbacks'],
) {
  if (
    (player as ICharacter).takingOver &&
    !data.command.includes('@takeover')
  ) {
    messageSendLogToPlayer(player, {
      message: 'You are in view-only mode.',
    });
    return;
  }

  let command: string = data.command;

  // happens *immediately*
  const isInstant = command.startsWith('!');

  // happens on the fast loop
  const isFast = command.startsWith('~');

  // if instant or fast, strip prefix
  if (isInstant || isFast) {
    command = command.substring(1);
  }

  // parse command args
  const args: IMacroCommandArgs = {
    stringArgs: '',
    arrayArgs: [],
    objArgs: {},
    overrideEffect: undefined,
    calledAlias: command,
    callbacks,
    spell: '',
  };

  if (data.args && isString(data.args)) {
    args.stringArgs = data.args;
    args.arrayArgs = commandArgsParse(data.args);
  } else if (data.args && isObject(data.args)) {
    args.objArgs = data.args;
  }

  // validate the command / prefixes
  const commandRef = commandRegistryGet(command);
  if (!commandRef) {
    const didyoumean = didYouMean(command, commandRegistryNames());
    let message = `Command "${command}" does not exist.`;
    if (didyoumean) {
      message = `${message} Did you mean "${didyoumean}"?`;
    }

    messageSendLogToPlayer(player, { message });
    return;
  }

  if (isDead(player) && !commandRef.canUseWhileDead) {
    messageSendLogToPlayer(player, {
      message: "You can't do that while you're dead!",
    });
    return;
  }

  if (isInstant && !commandRef.canBeInstant) {
    messageSendLogToPlayer(player, {
      message: `Command ${command} cannot be made instant.`,
    });
    return;
  }

  if (isFast && !commandRef.canBeFast) {
    messageSendLogToPlayer(player, {
      message: `Command ${command} cannot be made fast.`,
    });
    return;
  }

  if (commandRef.isGMCommand && !player.isGM) {
    messageSendLogToPlayer(player, {
      message: "You're not a GM.",
    });
    return;
  }

  if (commandRef.isGMCommand) {
    consoleLog(
      'GMCommand',
      `${player.name} running ${commandRef.aliases[0]} w/ "${args.stringArgs}".`,
    );
  }

  // check if we need to learn a spell before using it
  if (commandRef.requiresLearn) {
    args.spell = command;
  }

  // run or queue the command
  const callback = () => commandRef.execute(player, args);
  callback.args = args;

  if (isInstant) {
    if (!canAct(player)) return;
    callback();
  } else if (isFast) {
    player.actionQueue!.fast.push(callback as any);
  } else {
    player.actionQueue!.slow.push(callback as any);
  }
}
