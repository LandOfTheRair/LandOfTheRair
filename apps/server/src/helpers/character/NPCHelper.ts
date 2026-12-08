import { Injectable } from 'injection-js';

import { npcAllGet } from '@lotr/content';
import type { INPC } from '@lotr/interfaces';
import { Allegiance } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';

// functions related to MODIFYING an NPC
// not to be confused with NPCCreator which is for HELPER FUNCTIONS that CREATE NPCs

@Injectable()
export class NPCHelper extends BaseService {
  public init() {}

  public isNaturalResource(npc: INPC): boolean {
    return npc.allegiance === Allegiance.NaturalResource;
  }

  public tick(npc: INPC, tick: number): void {
    if (this.isNaturalResource(npc)) return;

    this.game.characterHelper.tick(npc, tick);
  }

  // search all npcs for similar things
  public searchNPCs(search: string): string[] {
    return Object.keys(npcAllGet()).filter((x) =>
      new RegExp(`.*${search}.*`, 'i').test(x),
    );
  }
}
