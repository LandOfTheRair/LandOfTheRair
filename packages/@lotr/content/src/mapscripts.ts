import type { IMapScriptData } from '@lotr/interfaces';
import { getContentKey } from './allcontent';

export function mapScriptDataGet(name: string): IMapScriptData | undefined {
  return getContentKey('mapScripts')[name];
}
