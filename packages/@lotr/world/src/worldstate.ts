import type {
  ICharacter,
  IMapState,
  IPlayer,
  IWorldMap,
} from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { InstancedWorldMap, WorldMap, worldMapIsDungeon } from './worldmap';

class WorldState {
  maps: Record<string, IWorldMap> = {};
  instances: Record<string, IWorldMap> = {};
  instanceNameToInstancePrototype: Record<string, string> = {};
  mapStates: Record<string, IMapState> = {};
  characterUUIDHash: Record<string, ICharacter> = {};
  players: Record<string, IPlayer> = {};
  playerMaps: Record<string, string> = {};
}

const worldState = new WorldState();

export function worldMapAdd(mapName: string, mapJson: any): void {
  worldState.maps[mapName] = new WorldMap(mapName, mapJson);
}

export function worldMapRemove(mapName: string): void {
  delete worldState.maps[mapName];
}

export function worldMapGet(mapName: string): IWorldMap | undefined {
  return worldState.maps[mapName];
}

export function worldGetMapAndState(mapName: string): {
  map: IWorldMap | undefined;
  state: IMapState | undefined;
} {
  return {
    map: worldState.instances[mapName] || worldState.maps[mapName],
    state: worldState.mapStates[mapName],
  };
}

// refresh the players state based on their map, shortcut
export function worldPlayerMapStateRefresh(player: IPlayer): void {
  const state = worldGetMapAndState(player.map)?.state;
  if (!state) return;

  state.triggerFullUpdateForPlayer(player);
}

export function worldMapInstanceAdd(mapName: string, mapJson: any): void {
  worldState.instances[mapName] = new InstancedWorldMap(mapName, mapJson);
}

export function worldMapInstanceRemove(mapName: string): void {
  delete worldState.instances[mapName];
}

export function worldMapInstanceGet(mapName: string): IWorldMap | undefined {
  return worldState.instances[mapName];
}

export function worldMapInstancePrototypeAdd(
  instanceName: string,
  prototypeName: string,
): void {
  worldState.instanceNameToInstancePrototype[instanceName] = prototypeName;
}

export function worldMapInstancePrototypeRemove(instanceName: string): void {
  delete worldState.instanceNameToInstancePrototype[instanceName];
}

export function worldMapStateAll(): IMapState[] {
  return Object.values(worldState.mapStates);
}

export function worldMapStateSet(mapName: string, mapState: IMapState): void {
  worldState.mapStates[mapName] = mapState;
}

export function worldMapStateRemove(mapName: string): void {
  delete worldState.mapStates[mapName];
}

export function worldMapStateGet(mapName: string): IMapState | undefined {
  return worldState.mapStates[mapName];
}

export function worldMapStateGetForCharacter(
  character: ICharacter,
): IMapState | undefined {
  return worldState.mapStates[character.map];
}

export function worldCharacterAdd(character: ICharacter): void {
  worldState.characterUUIDHash[character.uuid] = character;
}

export function worldCharacterRemove(character: ICharacter): void {
  delete worldState.characterUUIDHash[character.uuid];
}

export function worldCharacterGet(
  characterUUID: string,
): ICharacter | undefined {
  return worldState.characterUUIDHash[characterUUID];
}

export function worldPlayerAdd(player: IPlayer): void {
  worldState.players[player.username] = player;
}

export function worldPlayerRemove(username: string): void {
  delete worldState.players[username];
}

export function worldPlayerGet(username: string): IPlayer | undefined {
  return worldState.players[username];
}

export function worldPlayersAll(): IPlayer[] {
  return Object.values(worldState.players);
}

export function worldPlayerCount(): number {
  return Object.values(worldState.players).length;
}

export function worldPlayerMapSet(username: string, mapName: string): void {
  worldState.playerMaps[username] = mapName;
}

export function worldPlayerMapGet(username: string): string | undefined {
  return worldState.playerMaps[username];
}

export function worldPlayerMapRemove(username: string): void {
  delete worldState.playerMaps[username];
}

export function worldPlayersInMap(mapName: string): ICharacter[] {
  return Object.keys(worldState.playerMaps)
    .filter((x) => worldState.playerMaps[x] === mapName)
    .map((x) => worldPlayerGet(x)) as ICharacter[];
}

export function worldNumStepsTo(
  source: { x: number; y: number; map: string },
  target: { x: number; y: number },
): number {
  const xDiff = target.x - source.x;
  const yDiff = target.y - source.y;

  const map = worldGetMapAndState(source.map)?.map;
  if (!map) return 0;

  const steps =
    map.findPathExcludingWalls(
      source.x,
      source.y,
      source.x + xDiff,
      source.y + yDiff,
    ) ?? [];

  return steps.length;
}

// where a character's dropped gear goes, since some maps send it elsewhere
export function worldItemDropLocationGet(
  character: ICharacter,
  defaultX: number,
  defaultY: number,
): { state: IMapState; x: number; y: number } {
  let state = worldMapStateGet(character.map)!;
  let x = defaultX;
  let y = defaultY;

  if (worldMapIsDungeon(character.map)) {
    const instanceRef = worldMapInstanceGet(character.map);

    const newMap = instanceRef?.properties.gearDropMap ?? character.map;

    const instanceNewRef = worldMapInstanceGet(newMap);

    if (newMap !== character.map) {
      state = worldMapStateGet(newMap)!;
      x =
        instanceRef?.properties.gearDropX ??
        instanceNewRef?.respawnPoint.x ??
        10;
      y =
        instanceRef?.properties.gearDropY ??
        instanceNewRef?.respawnPoint.y ??
        10;
    }
  }

  // special case for non-dungeon, volatile maps (solokar, etc)
  const mapData = worldGetMapAndState(character.map);
  if (mapData.map?.properties.gearDropMap) {
    state = worldMapStateGet(mapData.map.properties.gearDropMap)!;
    if (state) {
      x = mapData.map.properties.gearDropX ?? mapData.map.respawnPoint.x;
      y = mapData.map.properties.gearDropY ?? mapData.map.respawnPoint.y;
    }
  }

  return { state, x, y };
}

// whether or not the player can get xp on the current map
export function worldMapExpCanGain(player: IPlayer): boolean {
  const map = worldGetMapAndState(player.map)?.map;
  if (!map) return false;

  return player.exp < map.maxLevelExp;
}

export function worldVFXTilesGet(
  center: { x: number; y: number; map: string },
  radius: number,
) {
  const tiles: { x: number; y: number }[] = [];

  for (let x = center.x - radius; x <= center.x + radius; x++) {
    for (let y = center.y - radius; y <= center.y + radius; y++) {
      const numStepsTo = worldNumStepsTo(center, {
        x,
        y,
      });
      const distanceTo = distanceFrom(center, { x, y });

      if (numStepsTo === distanceTo) tiles.push({ x, y });
    }
  }

  return tiles;
}
