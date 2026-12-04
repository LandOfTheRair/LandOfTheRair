const { TEST_DB, botName, readServerEnv, serverRequire } = require('./lib');

const { MongoClient } = serverRequire('mongodb');

async function withDb(dbName, fn) {
  const uri =
    process.env.DATABASE_URI ??
    readServerEnv().DATABASE_URI ??
    'mongodb://127.0.0.1:27017';
  const client = await MongoClient.connect(uri, { useUnifiedTopology: true });
  try {
    return await fn(client.db(dbName));
  } finally {
    await client.close();
  }
}

// GM commands set up the bots, and the server reads the flag when a character loads
async function flagBots(dbName, count) {
  const usernames = Array.from({ length: count }, (_, id) => botName(id));
  return withDb(dbName, async (db) => {
    const res = await db
      .collection('account')
      .updateMany(
        { username: { $in: usernames } },
        { $set: { isGameMaster: true, isTester: true } },
      );
    return res.matchedCount;
  });
}

async function dropTestDb(dbName) {
  if (dbName !== TEST_DB) {
    throw new Error(`Refusing to drop ${dbName}, only ${TEST_DB} can be reset`);
  }

  return withDb(dbName, (db) => db.dropDatabase());
}

module.exports = { withDb, flagBots, dropTestDb };
