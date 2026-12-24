import { heal } from '@lotr/characters';
import {
  worldGetMapAndState,
  worldMapStateGetForCharacter,
  worldMapIsDungeon,
} from '@lotr/core';
import { dbLogEntryAdd } from '@lotr/db';
import type { ICharacter, INPC } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { Effect } from '../../effect';

export class Dangerous extends Effect {
  // dangerous creatures heal 5% per tick out of combat when there are no hostiles in view
  override tick(char: ICharacter) {
    if (char.combatTicks) return;
    if (
      (worldMapStateGetForCharacter(char)?.getAllHostilesInRange(char, 4) ?? [])
        .length > 0
    ) {
      return;
    }
    heal(char, Math.floor(char.hp.maximum / 20));
  }

  override unapply(char: ICharacter) {
    if (worldMapIsDungeon(char.map)) return;

    const anticipatedRespawn = new Date();
    const respawnSeconds =
      worldGetMapAndState(char.map).state?.getNPCSpawner(char.uuid)
        ?.respawnTimeSeconds ?? 3600;
    anticipatedRespawn.setSeconds(
      anticipatedRespawn.getSeconds() + respawnSeconds,
    );
    dbLogEntryAdd(`${(char as INPC).npcId} was killed at ${new Date()}.`, {
      anticipatedRespawn: anticipatedRespawn.toString(),
    }).catch((e) => consoleError('Dangerous:KillLog', e));
  }
}
