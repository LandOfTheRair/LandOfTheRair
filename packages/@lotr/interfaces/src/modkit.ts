import type { Rollable } from './building-blocks';
import type { IDynamicEventMeta } from './dynamicevent';
import type { IItemDefinition } from './item';
import type { IMapScriptData } from './map';
import type { INPCDefinition, INPCScript } from './npc';
import type { IQuest } from './quest';
import type { IRecipe } from './recipe';
import type { ISpawnerData } from './spawner';

export interface IModKit {
  meta: {
    name: string;
    author: string;
    version: number;
    savedAt: number;
  };

  npcs: INPCDefinition[];
  items: IItemDefinition[];
  drops: Array<{ mapName?: string; regionName?: string; drops: Rollable[] }>;
  spawners: ISpawnerData[];
  recipes: IRecipe[];
  maps: any[];
  quests: IQuest[];
  dialogs: INPCScript[];
  events: IDynamicEventMeta[];
  mapScripts?: IMapScriptData[];
}
