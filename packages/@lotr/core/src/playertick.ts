import {
  canAct,
  getStat,
  hasLearned,
  hasLearnedFromItem,
  isDead,
  characterTick,
} from '@lotr/characters';
import { isHoliday } from '@lotr/content';
import type { Player } from '@lotr/db';
import { hasEffect } from '@lotr/effects';
import type { Holiday, IPlayer, IServerGame } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { logCrashContextEntry } from '@lotr/logger';
import { messageSendSimple } from '@lotr/messages';
import { transmissionPlayerPatchMarkDirty } from '@lotr/transmission';
import { worldGetMapAndState } from '@lotr/world';
import { itemLearnedSkillAbuse } from './itemuse';
import { movementDance } from './movement';
import { playerSkillFlag } from './playerskill';
import { playerRespawnPointReset } from './playerstatus';
import { teleportToRespawnPoint } from './teleport';

export function playerTick(
  game: IServerGame,
  player: Player,
  type: 'fast' | 'slow',
  tick: number,
): void {
  if (type === 'slow') {
    characterTick(player, tick);
    transmissionPlayerPatchMarkDirty(player);

    if (player.skillTicks > 0) {
      player.skillTicks--;
      if (player.skillTicks <= 0 && player.flaggedSkills.length > 0) {
        playerSkillFlag(player, []);
      }
    }
  }

  const canTakeActions = canAct(player);

  if (!canTakeActions && type === 'slow') {
    movementDance(game, player);
    return;
  }

  // do actions if we have any
  if (player.actionQueue && canTakeActions) {
    const queue = player.actionQueue[type] || [];

    const actions =
      type === 'fast' ? 5 : getStat(player as IPlayer, Stat.ActionSpeed) || 1;

    for (let i = 0; i < actions; i++) {
      const command = queue.shift();

      // if there isn't a command we can't do anything
      if (!command) continue;

      // check if we can actually cast this
      const args = (command as any).args;

      logCrashContextEntry(
        player,
        `${player.username}#${player.name}: ${args.calledAlias} ${args.stringArgs}`,
      );

      //  if we have a spell, we gotta do a lot of checks
      if (args.spell) {
        const [prefix, spell] = args.spell.split(' ');
        let learnedName = spell || prefix;
        let hasLearnedAbility = hasLearned(player, learnedName);
        if (
          !hasLearnedAbility &&
          (prefix === 'stance' ||
            prefix === 'powerword' ||
            prefix === 'findfamiliar' ||
            prefix === 'song')
        ) {
          learnedName = `${prefix}${spell}`;
          hasLearnedAbility = hasLearned(player, learnedName);
        }

        // if we have to bail because we dont know the spell, we let them know
        if (!hasLearnedAbility) {
          messageSendSimple(player, 'You do not know that ability!');
          continue;

          // otherwise, we know it, but we'll try to abuse an item for it
        } else {
          if (hasLearnedFromItem(player, learnedName)) {
            args.overrideEffect = itemLearnedSkillAbuse(player, learnedName);
          }
        }
      }

      // finally, we do the command
      command();
    }
  }

  // if we're on a dense tile, "respawn"
  const map = worldGetMapAndState(player.map)?.map;
  if (
    !hasEffect(player, 'WallWalk') &&
    !hasEffect(player, 'Passwall') &&
    !isDead(player) &&
    (map?.getWallAt(player.x, player.y) ||
      map?.getDenseDecorAt(player.x, player.y))
  ) {
    messageSendSimple(
      player,
      `Whoops. Tell a GM "invalid loc" happened at ${player.x}, ${player.y} on ${player.map}.`,
    );

    teleportToRespawnPoint(game, player);
  }

  // bop players who aren't subscribers out of subscriber maps
  if (map?.subscriberOnly && !player.subscriptionTier) {
    messageSendSimple(
      player,
      "This location is subscriber only, you'll have to come back later!",
    );

    playerRespawnPointReset(player);
    teleportToRespawnPoint(game, player);
  }

  if (map?.holiday && !isHoliday(map.holiday as Holiday) && !player.isGM) {
    messageSendSimple(
      player,
      'This location is not active during this time of year!',
    );

    teleportToRespawnPoint(game, player);
  }
}
