import type { IMapScript } from '@lotr/interfaces';

const mapScripts: Record<string, IMapScript> = {};

export function worldMapScriptAdd(script: IMapScript): void {
  mapScripts[script.name] = script;
}

export function worldMapScriptGet(map: string): IMapScript | undefined {
  return mapScripts[map];
}
