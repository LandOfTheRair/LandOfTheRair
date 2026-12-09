import { describe, expect, it } from 'vitest';
import { MetadataStorage } from './base';
import { dbPersistObjectGet, dbPrepareForTransmission } from './database';
import { Entity, Property } from './decorators';
import {
  BaseEntity,
  PROP_SERVER_ONLY,
  PROP_TEMPORARY,
  PROP_UNSAVED_SHARED,
} from './models/BaseEntity';
import { Player } from './models/orm/Player';

@Entity()
class MetaTestEntity extends BaseEntity {
  @Property(PROP_TEMPORARY()) temp: string;
  @Property(PROP_UNSAVED_SHARED()) shared: string;
  @Property(PROP_SERVER_ONLY()) secret: string;
  @Property() normal: string;
}

const makeMetaEntity = (): MetaTestEntity => {
  const entity = new MetaTestEntity();
  entity._id = 'id' as unknown as MetaTestEntity['_id'];
  entity.temp = 'temp';
  entity.shared = 'shared';
  entity.secret = 'secret';
  entity.normal = 'normal';
  return entity;
};

describe('entity metadata', () => {
  it('kebab-cases the collection name', () => {
    expect(MetadataStorage.getCollectionForEntity(MetaTestEntity)).toBe(
      'meta-test-entity',
    );
    expect(MetadataStorage.getCollectionForEntity(new Player())).toBe('player');
  });

  it('keeps temporary props off the object until set, then non-enumerable', () => {
    const entity = new MetaTestEntity();
    expect(entity.temp).toBeUndefined();
    expect(Object.keys(entity)).not.toContain('temp');

    entity.temp = 'temp';
    expect(entity.temp).toBe('temp');
    expect(Object.keys(entity)).not.toContain('temp');
  });

  // base entity options are stored under BaseEntity, so subclasses don't inherit them
  it('persists persisted props and createdAt, but not the id', () => {
    expect(dbPersistObjectGet(makeMetaEntity())).toEqual({
      createdAt: expect.any(Date),
      secret: 'secret',
      normal: 'normal',
    });
  });

  it('transmits everything except hidden props and the id', () => {
    expect(dbPrepareForTransmission(makeMetaEntity())).toEqual({
      createdAt: expect.any(Date),
      shared: 'shared',
      normal: 'normal',
    });
  });

  it('keeps a real player temporary field non-enumerable', () => {
    const player = new Player();
    player.swimElement = 'fire';

    expect(player.swimElement).toBe('fire');
    expect(Object.keys(player)).not.toContain('swimElement');
    expect(dbPrepareForTransmission(player)).not.toHaveProperty('swimElement');
  });
});
