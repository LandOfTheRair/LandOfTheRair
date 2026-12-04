const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const SERVER_DIR = path.join(ROOT, 'apps/server');
const TEST_DB = 'landoftherair2-loadtest';
const DEV_DB = 'landoftherair2';
const TEST_PORT = 6976;
const DEV_PORT = 6975;
const HOST = '127.0.0.1';
const PASSWORD = 'loadbot-local-only-pw';

// the scripts have no package of their own, so dependencies come from the server's install
const serverRequire = (name) =>
  require(require.resolve(name, { paths: [SERVER_DIR] }));

function readServerEnv() {
  const file = path.join(SERVER_DIR, '.env');
  if (!fs.existsSync(file)) return {};

  const env = {};
  fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .forEach((line) => {
      const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (match) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    });

  return env;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(port, route) {
  try {
    const res = await fetch(`http://${HOST}:${port}${route}`, {
      signal: AbortSignal.timeout(3000),
    });
    return await res.json();
  } catch {
    return undefined;
  }
}

function seededRandom(seed) {
  let s = seed + 1;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const botName = (id) => `LoadBot${id}`;

module.exports = {
  ROOT,
  SERVER_DIR,
  TEST_DB,
  DEV_DB,
  TEST_PORT,
  DEV_PORT,
  HOST,
  PASSWORD,
  serverRequire,
  readServerEnv,
  sleep,
  fetchJson,
  seededRandom,
  botName,
};
