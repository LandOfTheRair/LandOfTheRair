import { startCase } from 'lodash';

import { hasLearned } from '@lotr/characters';
import type {
  IDialogChatAction,
  IDialogChatActionOption,
  IPlayer,
} from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';
import { transmissionSendResponseToAccount } from '@lotr/transmission';

const FAMILIAR_PREFIX = 'findfamiliar';

export function familiarOptionsFor(player: IPlayer): IDialogChatActionOption[] {
  return Object.keys(player.learnedSpells ?? {})
    .filter(
      (spell) =>
        spell.startsWith(FAMILIAR_PREFIX) &&
        spell.length > FAMILIAR_PREFIX.length &&
        hasLearned(player, spell),
    )
    .map((spell) => spell.slice(FAMILIAR_PREFIX.length))
    .map((familiar) => ({
      text: startCase(familiar),
      action: `${FAMILIAR_PREFIX} ${familiar}`,
    }));
}

export function familiarsShow(player: IPlayer): void {
  const familiars = familiarOptionsFor(player);
  if (familiars.length === 0) {
    messageSendLogToPlayer(player, {
      message: 'You do not know how to summon any familiars.',
    });
    return;
  }

  const familiarChat: IDialogChatAction = {
    message: 'Summon which familiar?',
    displayTitle: 'Find Familiar',
    options: [{ text: 'None', action: 'noop' }, ...familiars],
  };

  transmissionSendResponseToAccount(
    player.username,
    GameServerResponse.DialogChat,
    familiarChat,
  );
}
