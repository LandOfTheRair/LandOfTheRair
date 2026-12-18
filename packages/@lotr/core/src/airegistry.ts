import type {
  BehaviorType,
  IAI,
  IAIBehavior,
  IMapState,
  INPC,
  IServerGame,
  ISpawner,
  IWorldMap,
} from '@lotr/interfaces';

export type AIConstructor = new (
  game: IServerGame,
  map: IWorldMap,
  mapState: IMapState,
  spawner: ISpawner,
  npc: INPC,
) => IAI;

export type NPCBehaviorConstructor = new () => IAIBehavior;

const aiBehaviors: Record<string, AIConstructor> = {};
const npcBehaviors: Partial<Record<BehaviorType, NPCBehaviorConstructor>> = {};

export function aiBehaviorAdd(name: string, ai: AIConstructor): void {
  aiBehaviors[name] = ai;
}

export function aiBehaviorGet(name: string): AIConstructor | undefined {
  return aiBehaviors[name];
}

export function npcBehaviorAdd(
  type: BehaviorType,
  behavior: NPCBehaviorConstructor,
): void {
  npcBehaviors[type] = behavior;
}

export function npcBehaviorGet(
  type: BehaviorType,
): NPCBehaviorConstructor | undefined {
  return npcBehaviors[type];
}
