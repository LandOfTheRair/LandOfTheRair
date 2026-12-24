import bcrypt from 'bcrypt';
import { isString } from 'lodash';
import { dbFindUser } from '@lotr/db';
import { authRateLimit } from './ratelimit';

export class PasswordCheckRoute {
  static setup(fastify: any) {
    fastify.post('/auth/password-check', authRateLimit, async (req, res) => {
      if (!req.body) {
        return res
          .code(400)
          .send({ error: 'Need to specify username and password.' });
      }

      const { username, password } = req.body;
      // objects here would be read as query operators
      if (!isString(username) || !username) {
        return res.code(400).send({ error: 'Need to specify username.' });
      }
      if (!isString(password) || !password) {
        return res.code(400).send({ error: 'Need to specify password.' });
      }
      const account = await dbFindUser(username);
      if (!account) {
        return res.code(400).send({ error: 'That account does not exist.' });
      }

      const passwordMatches =
        (await bcrypt.compare(password, account.password)) ||
        (account.temporaryPassword && account.temporaryPassword === password);
      if (!passwordMatches) {
        return res.code(400).send({ error: 'Incorrect password.' });
      }

      res.send({ success: true });
    });
  }
}
