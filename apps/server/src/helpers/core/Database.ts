import { Injectable } from 'injection-js';
import type { Collection, Db } from 'mongodb';
import { MongoClient } from 'mongodb';
import { BaseService } from '../../models/BaseService';

import { consoleError, consoleLog } from '@lotr/logger';
import type { BaseEntity } from '../../models/BaseEntity';
import type { Account } from '../../models/orm/Account';
import { MetadataStorage } from './db/base';

@Injectable()
export class Database extends BaseService {
  private client: MongoClient;
  private db: Db;

  public async init() {}

  public async tryConnect(source: string) {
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
        this.client = new MongoClient(process.env.DATABASE_URI as string, {
          useUnifiedTopology: true,
        });

        await this.client.connect();
        consoleLog(`${source}:DB`, 'Connected; pinging admin...');

        await this.client.db('admin').command({ ping: 1 });
        consoleLog(`${source}:DB`, 'Database connection established...');

        break;
      } catch (e) {
        consoleError(
          `${source}:DB`,
          new Error(
            `Database connection failed ${(e as Error).message}, retrying in 3 seconds...`,
          ),
        );

        await this.client.close();
        await new Promise((resolve) => {
          setTimeout(() => resolve(null), 3000);
        });
      }
    }

    this.db = this.client.db(process.env.DATABASE_NAME ?? 'landoftherair2');
  }

  public getCollection(entity): Collection {
    return this.getCollectionByName(
      MetadataStorage.getCollectionForEntity(entity),
    );
  }

  public getCollectionByName(name: string): Collection {
    return this.db.collection(name);
  }

  public async findSingle<T>(T, filter): Promise<T | null> {
    const foundSingle = await this.getCollection(T).findOne(filter);
    if (!foundSingle) return null;

    const newSingle = new T();

    Object.keys(foundSingle).forEach((key) => {
      newSingle[key] = foundSingle[key];
    });

    return newSingle;
  }

  public async removeSingle<T>(T, filter): Promise<any> {
    return this.getCollection(T).deleteOne(filter);
  }

  public async findUser(username: string): Promise<Account | null> {
    const coll = this.getCollectionByName('account');
    return await coll.findOne({ username });
  }

  public async findUserByEmail(email: string): Promise<Account | null> {
    const coll = this.getCollectionByName('account');
    return await coll.findOne({ email });
  }

  public async findMany<T>(T, filter): Promise<T[]> {
    const foundMany = await this.getCollection(T).find(filter).toArray();
    return foundMany.map((foundSingle) => {
      const newSingle = new T();

      Object.keys(foundSingle).forEach((key) => {
        newSingle[key] = foundSingle[key];
      });

      return newSingle;
    });
  }

  public getPersistObject(entity: BaseEntity): any {
    return MetadataStorage.getPersistObject(entity);
  }

  public async save(entity: BaseEntity): Promise<any> {
    const collection = this.getCollection(entity);
    return collection.replaceOne(
      { _id: entity._id },
      this.getPersistObject(entity),
      { upsert: true },
    );
  }

  public async delete(entity: BaseEntity): Promise<any> {
    const collection = this.getCollection(entity);
    return collection.findOneAndDelete({ _id: entity._id });
  }

  public prepareForTransmission(entity): any {
    return MetadataStorage.getEnumerableObject(entity);
  }
}
