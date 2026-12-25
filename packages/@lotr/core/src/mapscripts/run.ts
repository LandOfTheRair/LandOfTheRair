import { mapScriptDataGet } from '@lotr/content';
import type {
  ICharacter,
  IMapState,
  IServerGame,
  IWorldMap,
} from '@lotr/interfaces';
import { worldMapScriptGet } from '@lotr/world';
import { mapScriptDataHandleEvent, mapScriptDataSetup } from './data';

export function mapScriptExists(name: string): boolean {
  return !!mapScriptDataGet(name) || !!worldMapScriptGet(name);
}

// a map can have a data script and a code script under one name
export function mapScriptSetup(
  game: IServerGame,
  map: IWorldMap,
  state: IMapState,
): void {
  const name = map.properties.script;
  if (!name) return;

  const data = mapScriptDataGet(name);
  if (data) mapScriptDataSetup(data, map);

  worldMapScriptGet(name)?.setup(game, map, state);
}

export function mapScriptHandleEvent(
  game: IServerGame,
  map: IWorldMap,
  state: IMapState,
  event: string,
  trigger: ICharacter,
): void {
  const name = map.properties.script;
  if (!name) return;

  const data = mapScriptDataGet(name);
  if (data) mapScriptDataHandleEvent(data, event, map, state, trigger);

  worldMapScriptGet(name)?.handleEvent(game, event, { trigger });
}
