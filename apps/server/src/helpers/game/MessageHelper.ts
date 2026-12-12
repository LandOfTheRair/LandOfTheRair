import { Injectable } from 'injection-js';
import { set } from 'lodash';

import { worldNumStepsTo } from '@lotr/core';
import type { IMessageHelper } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class MessageHelper extends BaseService implements IMessageHelper {
  public init() {}

  public getVFXTilesForTile(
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

  public getMergeObjectFromArgs(args: string): any {
    const matches = args.match(/(?:[^\s"']+|['"][^'"]*["'])+/g) || [];

    const mergeObj = matches.reduce((obj, prop) => {
      const propData = prop.split('=');
      const key = propData[0];
      let val: string | number | boolean = propData[1];

      if (!val) return obj;

      val = val.trim();

      if (!isNaN(+val)) {
        val = +val;
      } else if (val.startsWith('"')) {
        val = val.substring(1, val.length - 1);
      }

      if (val === 'false') val = false;
      if (val === 'true') val = true;

      set(obj, key.trim(), val);
      return obj;
    }, {});

    return mergeObj;
  }
}
