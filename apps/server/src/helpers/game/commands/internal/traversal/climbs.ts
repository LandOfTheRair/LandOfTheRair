import {
  MacroCommand,
  worldGetMapAndState,
  teleport,
  movementTeleportInteractableCanUse,
  movementTeleportInteractableDestinationGet,
  movementTeleportInteractablePost,
} from '@lotr/core';
import { hasEffect } from '@lotr/effects';
import type { IMacroCommandArgs } from '@lotr/interfaces';
import { SoundEffect } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { messageSendLogToPlayer } from '@lotr/messages';

export class Climbs extends MacroCommand {
  override aliases = ['climbup', 'climbdown'];
  override canBeFast = true;

  override execute(player: Player, args: IMacroCommandArgs) {
    if (hasEffect(player, 'Snare')) {
      return this.sendMessage(player, 'You are snared!');
    }

    const map = worldGetMapAndState(player.map)?.map;
    if (!map) return;

    const interactable = map.getInteractableAt(player.x, player.y);

    if (
      !interactable ||
      !['ClimbUp', 'ClimbDown'].includes(interactable.type)
    ) {
      this.sendMessage(player, 'There is nowhere to grip here.');
      return;
    }

    if (!movementTeleportInteractableCanUse(player, interactable)) {
      return;
    }

    const teleportDestination = movementTeleportInteractableDestinationGet(
      player,
      interactable,
    );
    if (!teleportDestination) {
      messageSendLogToPlayer(player, {
        message:
          'It seems this portal is active, but the connection is severed.',
      });
      return;
    }

    teleport(this.game, player, {
      x: teleportDestination.x,
      y: teleportDestination.y,
      map: teleportDestination.map,
    });

    this.sendMessage(
      player,
      `You climb ${interactable.type === 'ClimbUp' ? 'up' : 'down'}.`,
      SoundEffect.EnvStairs,
    );

    movementTeleportInteractablePost(player, interactable);
  }
}
