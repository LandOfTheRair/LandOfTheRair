import { Entity, Property } from '../../decorators';
import { BaseEntity } from '../BaseEntity';

import type { IDynamicEvent } from '@lotr/interfaces';

@Entity()
export class DynamicEvent extends BaseEntity implements IDynamicEvent {
  @Property() name = '';
  @Property() description = '';
  @Property() endsAt = 0;
  @Property() statBoost = {};
  @Property() extraData: any = {};
}
