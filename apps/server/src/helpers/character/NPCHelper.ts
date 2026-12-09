import { Injectable } from 'injection-js';

import { npcAllGet } from '@lotr/content';
import { BaseService } from '../../models/BaseService';

// functions related to MODIFYING an NPC
// not to be confused with NPCCreator which is for HELPER FUNCTIONS that CREATE NPCs

@Injectable()
export class NPCHelper extends BaseService {
  public init() {}

  // search all npcs for similar things
  public searchNPCs(search: string): string[] {
    return Object.keys(npcAllGet()).filter((x) =>
      new RegExp(`.*${search}.*`, 'i').test(x),
    );
  }
}
