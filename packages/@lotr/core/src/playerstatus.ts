import { getStat, swimLevelGet } from '@lotr/characters';
import { settingGameGet, textGidDescriptionGet } from '@lotr/content';
import { hasEffect } from '@lotr/effects';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';
import type { BGM, IPlayer } from '@lotr/interfaces';
import { DamageClass, MessageType, Stat } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';
import { worldGetMapAndState } from '@lotr/world';
import { playerFOVCalculate } from './playerfov';

function playerSwimmingSet(
  player: IPlayer,
  element: DamageClass,
  swimLevel: number,
): void {
  player.swimElement = element;
  player.swimLevel = swimLevel;

  if (!hasEffect(player, 'Swimming') && !hasEffect(player, 'Drowning')) {
    if (element === DamageClass.Water) {
      if (hasEffect(player, 'WaterBreathing')) return;

      const swimDuration = getStat(player, Stat.STR);
      effectAdd(player, '', 'Swimming', {
        effect: { duration: swimDuration },
      });

      return;
    }

    if (element === DamageClass.Fire) {
      if (hasEffect(player, 'LavaBreathing')) return;

      effectAdd(player, '', 'Drowning', {
        effect: { duration: -1 },
      });
      return;
    }
  }
}

// reset swim level, fov, region desc
export function playerStatusReset(
  player: IPlayer,
  opts: { ignoreMessages?: boolean; sendFOV?: boolean } = { sendFOV: true },
) {
  playerFOVCalculate(player, opts.sendFOV);

  const map = worldGetMapAndState(player.map)?.map;
  if (!map) return;

  const z = map.getZLevelAt(player.x, player.y);
  player.z = z;

  const swimTile = map.getFluidAt(player.x, player.y);
  const swimInfo = swimLevelGet(swimTile);

  if (swimInfo) {
    playerSwimmingSet(player, swimInfo.element, swimInfo.swimLevel);
  } else {
    player.swimElement = '';
    player.swimLevel = 0;

    effectRemoveByName(player, 'Swimming');
    effectRemoveByName(player, 'Drowning');
  }

  // update the players BGM
  const newBGM = map.getBackgroundMusicAt(player.x, player.y);
  const oldBGM = player.bgmSetting;

  if (oldBGM !== newBGM) {
    player.bgmSetting = (newBGM || 'wilderness') as BGM;
  }

  // send message updates while the player is walking around the world
  if (!opts.ignoreMessages) {
    const regionDesc = map.getRegionDescriptionAt(player.x, player.y);

    let desc = '';

    const descObj =
      map.getInteractableAt(player.x, player.y) ||
      map.getDecorAt(player.x, player.y);
    desc = textGidDescriptionGet(descObj?.gid);

    // we do this to avoid unnecessary lookups
    if (!desc) {
      desc = textGidDescriptionGet(map.getFluidAt(player.x, player.y));
    }

    if (!desc) {
      desc = map.getFoliageAt(player.x, player.y)
        ? 'You are near some trees.'
        : '';
    }

    if (!desc) {
      desc = textGidDescriptionGet(map.getFloorAt(player.x, player.y));
    }

    if (!desc) {
      desc = textGidDescriptionGet(map.getTerrainAt(player.x, player.y));
    }

    // send a new region desc if possible
    const hasNewRegion = regionDesc && regionDesc !== player.lastRegionDesc;
    if (hasNewRegion) {
      player.lastRegionDesc = regionDesc;
      messageSendLogToPlayer(player, { message: regionDesc }, [
        MessageType.Environment,
      ]);
    } else if (!regionDesc) {
      player.lastRegionDesc = '';
    }

    // send a new tile desc if possible
    if (!hasNewRegion && desc && desc !== player.lastTileDesc) {
      player.lastTileDesc = desc;
      messageSendLogToPlayer(player, { message: desc }, [
        MessageType.Environment,
      ]);
    }
  }
}

// reset the players respawn to the default
export function playerRespawnPointReset(player: IPlayer): void {
  player.respawnPoint = settingGameGet('map', 'defaultRespawnPoint') ?? {
    map: 'Rylt',
    x: 68,
    y: 13,
  };
}
