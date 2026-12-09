import type { Collection, Db } from 'mongodb';
import { MongoClient } from 'mongodb';

import { consoleError, consoleLog } from '@lotr/logger';
import { MetadataStorage } from './base';
import type { BaseEntity } from './models/BaseEntity';
import type { Account } from './models/orm/Account';

let client: MongoClient;
let db: Db;

export async function dbConnect(source: string) {
  const fallbackUri = 'mongodb://127.0.0.1:27017';

  if (!process.env.DATABASE_URI) {
    consoleLog(
      `${source}:DB`,
      `No DATABASE_URI was specified, falling back to ${fallbackUri}`,
    );
    process.env.DATABASE_URI = fallbackUri;
  }

  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      consoleLog(`${source}:DB`, 'Connecting to database...');
      client = new MongoClient(process.env.DATABASE_URI as string, {
        useUnifiedTopology: true,
      });

      await client.connect();
      consoleLog(`${source}:DB`, 'Connected; pinging admin...');

      await client.db('admin').command({ ping: 1 });
      consoleLog(`${source}:DB`, 'Database connection established...');

      break;
    } catch (e) {
      consoleError(
        `${source}:DB`,
        new Error(
          `Database connection failed ${(e as Error).message}, retrying in 3 seconds...`,
        ),
      );

      await client.close();
      await new Promise((resolve) => {
        setTimeout(() => resolve(null), 3000);
      });
    }
  }

  db = client.db(process.env.DATABASE_NAME ?? 'landoftherair2');
}

export function dbCollectionByNameGet(name: string): Collection {
  return db.collection(name);
}

export function dbCollectionGet(entity): Collection {
  return dbCollectionByNameGet(MetadataStorage.getCollectionForEntity(entity));
}

export async function dbFindSingle<T>(T, filter): Promise<T | null> {
  const foundSingle = await dbCollectionGet(T).findOne(filter);
  if (!foundSingle) return null;

  const newSingle = new T();

  Object.keys(foundSingle).forEach((key) => {
    newSingle[key] = foundSingle[key];
  });

  return newSingle;
}

export async function dbRemoveSingle<T>(T, filter): Promise<any> {
  return dbCollectionGet(T).deleteOne(filter);
}

export async function dbFindUser(username: string): Promise<Account | null> {
  const coll = dbCollectionByNameGet('account');
  return await coll.findOne({ username });
}

export async function dbFindUserByEmail(
  email: string,
): Promise<Account | null> {
  const coll = dbCollectionByNameGet('account');
  return await coll.findOne({ email });
}

export async function dbFindMany<T>(T, filter): Promise<T[]> {
  const foundMany = await dbCollectionGet(T).find(filter).toArray();
  return foundMany.map((foundSingle) => {
    const newSingle = new T();

    Object.keys(foundSingle).forEach((key) => {
      newSingle[key] = foundSingle[key];
    });

    return newSingle;
  });
}

export function dbPersistObjectGet(entity: BaseEntity): any {
  return MetadataStorage.getPersistObject(entity);
}

export async function dbSave(entity: BaseEntity): Promise<any> {
  const collection = dbCollectionGet(entity);
  return collection.replaceOne(
    { _id: entity._id },
    dbPersistObjectGet(entity),
    {
      upsert: true,
    },
  );
}

export async function dbDelete(entity: BaseEntity): Promise<any> {
  const collection = dbCollectionGet(entity);
  return collection.findOneAndDelete({ _id: entity._id });
}

export function dbPrepareForTransmission(entity): any {
  return MetadataStorage.getEnumerableObject(entity);
}
