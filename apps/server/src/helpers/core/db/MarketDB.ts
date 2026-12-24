import { dbCollectionGet, MarketListing } from '@lotr/db';
import { Injectable } from 'injection-js';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class MarketDB extends BaseService {
  public async init() {
    dbCollectionGet(MarketListing).createIndex({ 'listingInfo.seller': 1 });
  }
}
