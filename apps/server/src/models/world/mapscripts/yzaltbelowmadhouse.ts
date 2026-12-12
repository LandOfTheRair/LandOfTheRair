import { groundChestIsLooted } from '@lotr/ground';
import type { IMapScript } from '@lotr/interfaces';

import type { MapState, WorldMap } from '@lotr/core';
import type { IServerGame } from '@lotr/interfaces';
import { itemCreate, itemCreateGold } from '@lotr/content';

export class YzaltBelowMadhouseScript implements IMapScript {
  readonly name = 'Yzalt Below Madhouse';

  setup(game: IServerGame, map: WorldMap, mapState: MapState) {
    if (!groundChestIsLooted(map.name, 'Chest 1')) {
      const gold = itemCreateGold(100000);
      const scale = itemCreate('Ether Scale');
      const scale2 = itemCreate('Ether Scale');

      const chest1 = map.findInteractableByName('Chest 1');
      chest1.searchItems = [gold, scale, scale2];
    }
  }

  events() {}

  handleEvent() {}
}
