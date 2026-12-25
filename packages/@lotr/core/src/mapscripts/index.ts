import { worldMapScriptAdd } from '@lotr/world';
import { RisanMinesScript } from './risanmines';

export * from './run';

export function mapScriptsRegisterAll(): void {
  worldMapScriptAdd(new RisanMinesScript());
}
