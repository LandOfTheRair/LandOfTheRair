import { worldMapScriptAdd } from '@lotr/world';
import { DedlaenMazeScript } from './dedlaenmaze';
import { RisanMinesScript } from './risanmines';
import { RyltBeneathPrisonScript } from './ryltbeneathprison';
import { RyltCaveUpstairsScript } from './ryltcaveupstairs';
import { YzaltBasementScript } from './yzaltbasement';
import { YzaltBelowMadhouseScript } from './yzaltbelowmadhouse';

export function mapScriptsRegisterAll(): void {
  [
    new DedlaenMazeScript(),
    new RisanMinesScript(),
    new RyltBeneathPrisonScript(),
    new RyltCaveUpstairsScript(),
    new YzaltBasementScript(),
    new YzaltBelowMadhouseScript(),
  ].forEach((script) => worldMapScriptAdd(script));
}
