import { groundChestIsLooted } from '@lotr/ground';
import type { IMapScript } from '@lotr/interfaces';

import type { MapState, WorldMap } from '@lotr/core';
import type { IServerGame } from '@lotr/interfaces';
import { itemCreate } from '@lotr/content';
import { rngLootChooseWithReplacement } from '@lotr/rng';

export class YzaltBasementScript implements IMapScript {
  readonly name = 'Yzalt Basement';

  setup(game: IServerGame, map: WorldMap, mapState: MapState) {
    if (!groundChestIsLooted(map.name, 'Chest 1')) {
      const possibleItems = [
        'Steffen Offensive Sash',
        'Yzalt Basic Sash',
        'Heniz Agility Sash',
        'Yzalt MagicResist Bracers',
        'Heniz Dexterity Bracers',
        'Yzalt Defensive Claws',
        'Yzalt Combat Boots',
        'Yzalt Combat Amulet',
        'Yzalt Armor Ring',
        'Steffen DamageResist Ring',
        'Heniz Intelligence Ring',
        'Heniz Battlemage Gloves',
        'Steffen Strength Gloves',
        'Steffen Mana Ring',
        'Steffen Wisdom Amulet',
      ];

      const items = rngLootChooseWithReplacement(possibleItems).map((x) =>
        itemCreate(x),
      );
      const chest1 = map.findInteractableByName('Chest 1');
      chest1.searchItems = items;
    }
  }

  events() {}

  handleEvent() {}
}
