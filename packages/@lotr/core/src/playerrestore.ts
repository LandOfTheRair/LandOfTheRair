import { isDead, statLosePermanent } from '@lotr/characters';
import { settingGameGet, traitLevelValue } from '@lotr/content';
import type { Player } from '@lotr/db';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';
import { equipmentEffectsTryCast } from '@lotr/equipment';
import { corpsePlayerRemove, corpseRefGet, corpseRemove } from '@lotr/ground';
import type { IPlayer, IServerGame } from '@lotr/interfaces';
import { Direction, ItemClass, Stat } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';
import { oneInX } from '@lotr/rng';
import { worldGetMapAndState } from '@lotr/world';
import { teleport, teleportToRespawnPoint } from './teleport';

// revive the player from their death
export function playerRestore(
  game: IServerGame,
  player: IPlayer,
  {
    x,
    y,
    map,
    shouldRot,
  }: { x?: number; y?: number; map?: string; shouldRot?: boolean } = {},
): void {
  // store old pos to look up corpse
  const oldX = player.x;
  const oldY = player.y;
  const oldMap = player.map;

  const corpseRef = corpseRefGet(player.username);

  // remove our corpse if we have one
  if (corpseRef) {
    const oldMapState = worldGetMapAndState(oldMap)?.state;
    oldMapState?.removeItemFromGround(
      oldX,
      oldY,
      ItemClass.Corpse,
      corpseRef.uuid,
    );

    if (x && y && map) {
      const newMapState = worldGetMapAndState(map)?.state;
      newMapState?.removeItemFromGround(x, y, ItemClass.Corpse, corpseRef.uuid);
    }

    corpseRemove(corpseRef);
  }

  corpsePlayerRemove(player.username);

  if (!isDead(player)) return;

  const bonusHP = Math.min(
    player.hp.maximum,
    Math.floor(
      player.hp.maximum * traitLevelValue(player, 'EtherRecombobulation'),
    ),
  );

  player.hp.current = 1 + bonusHP;
  player.dir = Direction.South;

  // we *must* remove the Dead effect before reviving, otherwise the handlers for leaving maps etc will go bonkers
  effectRemoveByName(player, 'Dead');

  // we're being revived
  if (x && y && map) {
    teleport(game, player as Player, { x, y, map });

    // tele to respawn point (maybe), then reset some vars
  } else {
    // first, we check if the map is a "respawnKick" map, which means it will kick us back to the maps specified respawn time
    const mapData = worldGetMapAndState(player.map);
    const props = mapData.map?.properties;

    if (
      props &&
      props.respawnKick &&
      props.kickMap &&
      props.kickX &&
      props.kickY
    ) {
      const respawnMap = props.kickMap;
      const respawnX = props.kickX ?? 0;
      const respawnY = props.kickY ?? 0;

      teleport(game, player as Player, {
        x: respawnX,
        y: respawnY,
        map: respawnMap,
      });

      // if it isn't, then we can teleport to our respawn point
    } else {
      teleportToRespawnPoint(game, player as Player);
    }
  }

  equipmentEffectsTryCast(player);

  const defaultInvulnDuration =
    settingGameGet('character', 'defaultInvulnDuration') ?? 3;
  const invulnDuration =
    defaultInvulnDuration + traitLevelValue(player, 'RecombobulativeBarrier');
  effectAdd(player, '', 'LimitedInvulnerability', {
    effect: { duration: invulnDuration },
  });

  // if we rotted... deal with that
  if (shouldRot) {
    messageSendLogToPlayer(player, {
      message: 'You feel a churning sensation...',
    });

    const rotStatThreshold = settingGameGet('corpse', 'rotStatThreshold') ?? 5;

    const strLossChance = settingGameGet('corpse', 'rotStrLossChance') ?? 5;

    if (
      (player.stats?.[Stat.STR] ?? 0) > rotStatThreshold &&
      oneInX(strLossChance)
    ) {
      statLosePermanent(player, Stat.STR, 1);
    }

    const agiLossChance = settingGameGet('corpse', 'rotAgiLossChance') ?? 5;

    if (
      (player.stats?.[Stat.AGI] ?? 0) > rotStatThreshold &&
      oneInX(agiLossChance)
    ) {
      statLosePermanent(player, Stat.AGI, 1);
    }
  }
}
