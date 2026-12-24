import { achievementEarn, isPlayer, oneToLUK } from '@lotr/characters';
import {
  achievementGetRelatedNPC,
  itemCreateGold,
  npcGet,
} from '@lotr/content';
import { effectsClearForDeath } from '@lotr/effects-engine';
import type { ICharacter, INPC, IPlayer, ISimpleItem } from '@lotr/interfaces';
import { Currency, Direction } from '@lotr/interfaces';
import { worldEventTrackNPCKill, worldGetMapAndState } from '@lotr/world';
import { agroForgetCharacter } from './agro';
import { lootNPCGet } from './loot';

// dispatch ai death, calculate loot drops
// corpses are optional, since some enemies might not have any - in this case, drop loot on ground
export function npcDie(
  dead: INPC,
  corpse?: ISimpleItem,
  killer?: ICharacter,
): void {
  const state = worldGetMapAndState(dead.map)?.state;
  state?.getNPCSpawner(dead.uuid)?.getNPCAI(dead.uuid)?.death(killer);

  agroForgetCharacter(dead, (uuid) => state?.getCharacterByUUID(uuid));

  worldEventTrackNPCKill(dead.npcId);

  const ach = achievementGetRelatedNPC(dead.npcId);
  if (killer && dead.npcId && ach && isPlayer(killer)) {
    achievementEarn(killer as IPlayer, ach.name);
  }

  if (!dead.noItemDrop) {
    if (!state) return;

    const allItems: ISimpleItem[] = [];

    // always drop gold
    const goldHeld = dead.currency?.[Currency.Gold] ?? 0;
    if (goldHeld > 0) {
      const gold = itemCreateGold(goldHeld);
      allItems.push(gold);
    }

    // we always add the sack
    if (dead.items.sack.items.length > 0) {
      allItems.push(...dead.items.sack.items);
    }

    const bonus = killer ? oneToLUK(killer) : 0;

    // roll items for the npc specifically
    const rolledItems = lootNPCGet(dead, bonus);
    allItems.push(...rolledItems);

    // attach items to corpse and put that on the ground
    if (corpse) {
      // not every NPC has an npcId (f.ex, green NPCs)
      if (dead.npcId) {
        const baseNPC = npcGet(dead.npcId)!;
        corpse.mods.corpseLevel =
          baseNPC.tanSkillRequired ?? baseNPC?.level ?? dead.level;
      }

      corpse.mods.searchItems = allItems;
      corpse.mods.tansFor = dead.tansFor || '';
      corpse.mods.playersHeardDeath = state
        .getAllPlayersInRange(dead, 4)
        .map((x) => x.uuid);
      state.addItemToGround(dead.x, dead.y, corpse);

      // drop items on ground
    } else {
      state.addItemsToGround(dead.x, dead.y, allItems);
    }
  }
}

export function npcDieFake(dead: INPC): void {
  effectsClearForDeath(dead);
  dead.hp.current = -1;
  dead.dir = Direction.Center;
  dead.noItemDrop = true;
  dead.noCorpseDrop = true;
  npcDie(dead);
}
