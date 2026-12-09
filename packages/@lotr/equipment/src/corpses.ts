import type { ICharacter, IPlayer, ISimpleItem } from '@lotr/interfaces';

const playerCorpseRefs: Record<string, ISimpleItem> = {}; // username:corpseitem

export function corpsePlayerRefGet(username: string): ISimpleItem | undefined {
  return playerCorpseRefs[username];
}

export function corpsePlayerRefSet(
  username: string,
  corpse: ISimpleItem,
): void {
  playerCorpseRefs[username] = corpse;
}

export function corpsePlayerRefRemove(username: string): void {
  delete playerCorpseRefs[username];
}

// move a corpse from the map into a players hands
export function corpseMarkHeld(
  corpse: ISimpleItem,
  character: ICharacter,
): void {
  if (!corpse.mods.corpseUsername) return;
  playerCorpseRefs[corpse.mods.corpseUsername] = corpse;

  corpse.mods.lastHeldBy = (character as IPlayer).username;
  delete corpse.mods.lastX;
  delete corpse.mods.lastY;
  delete corpse.mods.lastMap;
}

// move a corpse from a players hands onto the map
export function corpseMoveOntoMap(
  corpse: ISimpleItem,
  heldBy: ICharacter,
): void {
  if (!corpse.mods.corpseUsername) return;
  playerCorpseRefs[corpse.mods.corpseUsername] = corpse;

  corpse.mods.lastHeldBy = undefined;
  corpse.mods.lastX = heldBy.x;
  corpse.mods.lastY = heldBy.y;
  corpse.mods.lastMap = heldBy.map;
}
