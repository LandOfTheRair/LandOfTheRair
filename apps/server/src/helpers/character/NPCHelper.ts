import { Injectable } from 'injection-js';

import { npcAllGet } from '@lotr/content';
import { BaseService } from '../../models/BaseService';

// functions related to MODIFYING an NPC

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
