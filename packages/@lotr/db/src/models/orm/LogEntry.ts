import { Entity, Property } from '../../decorators';
import { BaseEntity } from '../BaseEntity';

@Entity()
export class LogEntry extends BaseEntity {
  @Property() timestamp: number;
  @Property() message: string;
  @Property() extraData: any;
}
