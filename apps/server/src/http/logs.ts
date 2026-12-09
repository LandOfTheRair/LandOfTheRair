import { escapeRegExp } from 'lodash';

import { dbCollectionByNameGet } from '@lotr/db';

export class LogsRoute {

  static setup(fastify: any) {

    const entries = dbCollectionByNameGet('log-entry');

    fastify.all('/debug/logs/all', async (req, res) => {

      const args = req.query.search ? { message: { $regex: escapeRegExp(String(req.query.search)), $options: 'si' } } : {};
      const search = await entries.find(args).toArray();
      res.send(search.reverse());
    });
  }

}
