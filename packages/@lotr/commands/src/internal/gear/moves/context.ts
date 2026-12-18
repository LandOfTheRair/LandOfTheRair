import type { IPlayer, IServerGame, ISimpleItem } from '@lotr/interfaces';

export interface IMoveContext {
  game: IServerGame;
  player: IPlayer;
  src: string;
  srcSlot: string;
  dest: string;
  destSlot: string;
  notify: (message: string) => void;
}

export interface IMoveSource {
  item: ISimpleItem;
  take: () => ISimpleItem;
  // pays for the item, only once it has been placed
  settle?: () => void;
}

export type MovePlacer = (take: () => ISimpleItem) => void;
