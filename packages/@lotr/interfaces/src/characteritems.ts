import type { ItemSlot } from './building-blocks';
import type { IItemContainer } from './character';
import type { ISimpleItem } from './item';

export interface ICharacterItems {
  equipment: Partial<Record<ItemSlot, ISimpleItem>>;

  sack: IItemContainer;
  belt: IItemContainer;

  buyback: ISimpleItem[];
}
