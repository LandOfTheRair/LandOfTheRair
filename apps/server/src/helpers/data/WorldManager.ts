import { Injectable } from 'injection-js';
import { LoggerTimer } from 'logger-timer';
import path from 'path';
import fs from 'fs-extra';
import readdir from 'recursive-readdir';
import { worldMapScriptAdd, worldMapsLoad } from '@lotr/core';
import type { IWorldManager } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';
import * as MapScripts from '../../models/world/mapscripts';

@Injectable()
export class WorldManager extends BaseService implements IWorldManager {
  public async init() {
    // load map scripts first
    Object.keys(MapScripts).forEach((mapScript) => {
      worldMapScriptAdd(new MapScripts[mapScript]());
    });

    const timer = new LoggerTimer({
      isActive: !process.env.DISABLE_TIMERS,
      dumpThreshold: 500,
    });

    timer.startTimer('basemaps');
    const baseMaps = await readdir('content/maps');
    timer.stopTimer('basemaps');

    timer.startTimer('outputmaps');
    const outMaps = await readdir('content/_output/maps');
    timer.stopTimer('outputmaps');

    const allMaps = [...baseMaps, ...outMaps];

    timer.startTimer('readmaps');
    const loadedMaps: Array<{ name: string; map: any }> = await Promise.all(
      allMaps
        .filter((x) => !x.includes('generated'))
        .map(async (x) => ({
          name: path.basename(x, '.json'),
          map: await fs.readJson(x),
        })),
    );
    timer.stopTimer('readmaps');

    timer.startTimer('loadmaps');
    worldMapsLoad(this.game, loadedMaps, timer);
    timer.stopTimer('loadmaps');

    timer.dumpTimers();
  }
}
