import { syncBaseStatistics } from '@lotr/characters';
import type { Player } from '@lotr/db';
import { dbPlayerSave, dbPlayerSaveReformat, dbPlayersSave } from '@lotr/db';
import { consoleError } from '@lotr/logger';
import { worldPlayersAll } from '@lotr/world';

export async function playerSave(player: Player): Promise<void> {
  dbPlayerSaveReformat(player);
  syncBaseStatistics(player);

  await dbPlayerSave(player);
}

export async function playerSaveAll(): Promise<void> {
  const players = worldPlayersAll() as Player[];
  if (players.length === 0) return;

  players.forEach((player) => {
    dbPlayerSaveReformat(player);
    syncBaseStatistics(player);
  });

  await dbPlayersSave(players);
}

// for callers that can't await the save, so a failure names where it came from
export function playerSaveAllInBackground(source: string): void {
  const count = worldPlayersAll().length;

  playerSaveAll().catch((e) =>
    consoleError(`PlayerSave:${source}`, e, `${count} players`),
  );
}
