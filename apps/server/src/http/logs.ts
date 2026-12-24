import { escapeRegExp } from 'lodash';

import { dbCollectionByNameGet } from '@lotr/db';

const MAX_ENTRIES = 500;
const MAX_SEARCH_LENGTH = 100;

export class LogsRoute {
  static setup(fastify: any) {
    const entries = dbCollectionByNameGet('log-entry');

    fastify.all('/debug/logs/all', async (req, res) => {
      const search = String(req.query.search ?? '').slice(0, MAX_SEARCH_LENGTH);
      const args = search
        ? { message: { $regex: escapeRegExp(search), $options: 'si' } }
        : {};

      const newestFirst = await entries
        .find(args)
        .sort({ _id: -1 })
        .limit(MAX_ENTRIES)
        .toArray();

      res.send(newestFirst);
    });
  }
}
