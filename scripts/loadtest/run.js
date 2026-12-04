// Usage: node scripts/loadtest/run.js <scenario> [--bots N] [--seconds S] [--warmup S] [--behavior B] [--label L] [--profile] [--reset] [--attach [port]] [--force]
const { spawn, execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { monitorEventLoopDelay } = require('perf_hooks');

const { flagBots, dropTestDb } = require('./accounts');
const { createStats, ensureAccount, startBot } = require('./bots');
const { loadLocations } = require('./locations');
const {
  INSPECT_PORT,
  profileGameWorker,
  summarizeProfile,
} = require('./profile');
const { collectWindows, summarize, waitForSteadyWorld } = require('./sample');
const { SCENARIOS } = require('./scenarios');
const {
  ROOT,
  SERVER_DIR,
  TEST_DB,
  DEV_DB,
  TEST_PORT,
  DEV_PORT,
  HOST,
  fetchJson,
  sleep,
} = require('./lib');

const RESULTS_DIR = path.join(__dirname, 'results');
const PID_FILE = path.join(RESULTS_DIR, '.server.pid');
const BOTS_PER_SECOND = 5;
const MAX_WARMUP_SECONDS = 240;
const COUNTERS = ['messages', 'attacks', 'kills', 'damageTaken', 'deaths'];

function parseArgs(argv) {
  const [scenario, ...rest] = argv;
  const opts = { scenario, flags: {} };
  for (let i = 0; i < rest.length; i++) {
    const key = rest[i].replace(/^--/, '');
    const next = rest[i + 1];
    const hasValue = next !== undefined && !next.startsWith('--');
    opts.flags[key] = hasValue ? next : true;
    if (hasValue) i++;
  }

  return opts;
}

function resolveOptions({ scenario, flags }) {
  const base = SCENARIOS[scenario];
  if (!base) {
    throw new Error(
      `Unknown scenario "${scenario}". Scenarios: ${Object.keys(SCENARIOS).join(', ')}`,
    );
  }

  const attach =
    flags.attach === undefined
      ? undefined
      : +(flags.attach === true ? DEV_PORT : flags.attach);
  return {
    scenario,
    ...base,
    bots: +(flags.bots ?? base.bots),
    seconds: +(flags.seconds ?? base.seconds),
    warmup: +(flags.warmup ?? 30),
    behavior: flags.behavior ?? base.behavior,
    label:
      flags.label ??
      `${scenario}-${new Date().toISOString().replace(/[:.]/g, '-')}`,
    profile: !!flags.profile,
    reset: !!flags.reset,
    force: !!flags.force,
    attach,
    port: attach ?? TEST_PORT,
    database: attach ? (process.env.DATABASE_NAME ?? DEV_DB) : TEST_DB,
  };
}

function newestMtime(dirs) {
  let newest = 0;
  dirs
    .filter((d) => fs.existsSync(d))
    .forEach((dir) => {
      fs.readdirSync(dir, { recursive: true }).forEach((file) => {
        newest = Math.max(newest, fs.statSync(path.join(dir, file)).mtimeMs);
      });
    });

  return new Date(newest).toISOString();
}

function buildInfo() {
  const git = (cmd) => execSync(`git ${cmd}`, { cwd: ROOT }).toString();
  const status = git('status --porcelain');
  const packages = fs.readdirSync(path.join(ROOT, 'packages/@lotr'));
  return {
    sha: git('rev-parse HEAD').trim(),
    dirty: status.trim().length > 0,
    diffHash: crypto
      .createHash('sha1')
      .update(status + git('diff HEAD'))
      .digest('hex')
      .slice(0, 12),
    distTime: newestMtime([
      path.join(SERVER_DIR, 'dist'),
      ...packages.map((p) => path.join(ROOT, 'packages/@lotr', p, 'dist')),
    ]),
  };
}

function startServer(opts, logFile) {
  const log = fs.openSync(logFile, 'w');
  const args = [
    ...(opts.profile ? [`--inspect=${HOST}:${INSPECT_PORT}`] : []),
    '-r',
    'source-map-support/register',
    'dist/src/core/index.js',
  ];
  const child = spawn(process.execPath, args, {
    cwd: SERVER_DIR,
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      DATABASE_NAME: TEST_DB,
      TICK_PROFILE_SECONDS: '10',
    },
    stdio: ['ignore', log, log],
  });
  child.exited = false;
  child.on('exit', () => (child.exited = true));
  fs.writeFileSync(PID_FILE, String(child.pid));
  return child;
}

async function waitForServer(port, child) {
  for (let i = 0; i < 90; i++) {
    if (child?.exited) {
      throw new Error('The server exited while starting, see its log');
    }
    if (await fetchJson(port, '/debug/process')) return;
    await sleep(1000);
  }

  throw new Error(`No server answered on port ${port}`);
}

async function prepareAccounts(opts, stats) {
  for (let id = 0; id < opts.bots; id += BOTS_PER_SECOND) {
    const batch = [];
    for (let j = id; j < Math.min(id + BOTS_PER_SECOND, opts.bots); j++) {
      batch.push(ensureAccount(opts.port, j, stats));
    }
    await Promise.all(batch);
  }

  const matched = await flagBots(opts.database, opts.bots);
  if (matched < opts.bots) {
    throw new Error(
      `Only ${matched} of ${opts.bots} bot accounts were found in ${opts.database}`,
    );
  }
}

async function startBots(opts, stats, locations) {
  const started = [];
  for (let id = 0; id < opts.bots; id++) {
    started.push(
      startBot({
        id,
        port: opts.port,
        behavior: opts.behavior,
        spot: opts.spot?.(id, locations),
        stats,
      }),
    );
    if ((id + 1) % BOTS_PER_SECOND === 0) await sleep(1000);
  }

  for (let i = 0; i < 120 && stats.ready < opts.bots; i++) await sleep(1000);
  if (stats.ready < opts.bots) {
    throw new Error(`Only ${stats.ready} of ${opts.bots} bots finished setup`);
  }

  return started;
}

function logWindow(w) {
  console.log(
    `  window players=${w.players} npcs=${w.npcs} work=${w.workAvgMs}/${w.workP95Ms}ms busy=${w.busyPercent}% fastTick=${w.fastTickMs}ms npcTick=${w.npcTickMs}ms rss=${w.rssMB}MB${w.valid ? '' : ' (dropped)'}`,
  );
}

function snapshot(stats, started) {
  const out = { wireBytes: 0 };
  COUNTERS.forEach((key) => (out[key] = stats[key]));
  started.forEach(({ bot }) => (out.wireBytes += bot.wireBytes()));
  return out;
}

// bot counters cover only the measured windows, so runs with different warmups compare
function counterDelta(before, after) {
  const out = {};
  Object.keys(before).forEach((key) => (out[key] = after[key] - before[key]));
  return out;
}

async function measure(opts, server, stats, started) {
  const loopDelay = monitorEventLoopDelay({ resolution: 20 });
  loopDelay.enable();
  const before = snapshot(stats, started);
  const profiling = opts.profile
    ? profileGameWorker(Math.min(30, Math.floor(opts.seconds / 2))).catch(
        (e) => ({ error: e.message }),
      )
    : undefined;
  const windows = await collectWindows(
    opts.port,
    Date.now() + opts.seconds * 1000,
    opts.bots,
    logWindow,
  );
  loopDelay.disable();
  if (server?.exited) throw new Error('The server exited during the run');

  const profile = await profiling;
  return {
    windows,
    measured: counterDelta(before, snapshot(stats, started)),
    profile: !profile || profile.error ? profile : summarizeProfile(profile),
    botEventLoop: {
      p99Ms: Math.round(loopDelay.percentile(99) / 1e4) / 100,
      maxMs: Math.round(loopDelay.max / 1e4) / 100,
    },
  };
}

function botStats(stats) {
  const { levels, ...rest } = stats;
  const levelSum = levels.reduce((a, b) => a + b, 0);
  COUNTERS.forEach((key) => delete rest[key]);
  return {
    ...rest,
    averageLevel: levels.length ? levelSum / levels.length : 0,
  };
}

function runFailures(stats, summary, profile) {
  const failures = [];
  if (summary.windows === 0) failures.push('no valid windows');
  if (stats.setupFailures > 0) {
    failures.push(`${stats.setupFailures} bots missed their spot or saber`);
  }
  if (stats.disconnects > 0)
    failures.push(`${stats.disconnects} bots disconnected`);
  if (profile?.error) failures.push(`profile failed: ${profile.error}`);
  return failures;
}

function writeResult(opts, file, data) {
  const summary = summarize(data.windows);
  const result = {
    label: opts.label,
    scenario: opts.scenario,
    behavior: opts.behavior,
    bots: opts.bots,
    seconds: opts.seconds,
    mode: opts.attach ? 'attached' : 'own',
    profiled: opts.profile,
    port: opts.port,
    database: opts.database,
    reset: opts.reset,
    failures: runFailures(data.stats, summary, data.profile),
    ...data.context,
    measured: data.measured,
    botStats: botStats(data.stats),
    botEventLoop: data.botEventLoop,
    ...summary,
    profile: data.profile,
    rawWindows: data.windows,
  };
  fs.writeFileSync(file, JSON.stringify(result, null, 2));
  return result;
}

function stalePidHint() {
  if (!fs.existsSync(PID_FILE)) return '';
  return ` (a load test server from an earlier run had pid ${fs.readFileSync(PID_FILE, 'utf8')})`;
}

async function preflight(opts, resultFile) {
  if (fs.existsSync(resultFile) && !opts.force) {
    throw new Error(`${resultFile} exists, pass --force to overwrite it`);
  }
  if (!opts.attach && (await fetchJson(TEST_PORT, '/debug/process'))) {
    throw new Error(
      `Something already answers on ${TEST_PORT}${stalePidHint()}, stop it first`,
    );
  }
  if (opts.attach && (opts.reset || opts.profile)) {
    throw new Error(
      '--reset and --profile only work with the load test server',
    );
  }
  if (opts.profile && (await fetchJson(INSPECT_PORT, '/json/list'))) {
    throw new Error(`An inspector already answers on ${INSPECT_PORT}`);
  }
  if (opts.reset) await dropTestDb(opts.database);
}

async function startWorld(opts, cleanup) {
  const server = opts.attach
    ? undefined
    : startServer(opts, path.join(RESULTS_DIR, `${opts.label}.server.log`));
  cleanup.server = server;
  await waitForServer(opts.port, server);

  const stats = createStats();
  console.log(`preparing ${opts.bots} accounts in ${opts.database}`);
  await prepareAccounts(opts, stats);
  console.log(`starting ${opts.bots} bots (${opts.behavior})`);
  cleanup.started = await startBots(opts, stats, loadLocations());
  return { server, stats };
}

async function warmUp(opts) {
  console.log(`all bots ready, warming up for at least ${opts.warmup}s`);
  const warmup = await waitForSteadyWorld(
    opts.port,
    opts.warmup,
    MAX_WARMUP_SECONDS,
  );
  const note = warmup.steady ? '' : ' (NPC count still changing)';
  console.log(`warmed up in ${warmup.seconds}s${note}`);
  return warmup;
}

function report(result, file) {
  const s = result.summary;
  const m = result.measured;
  console.log(
    `${result.label}: ${result.windows} windows, fastTick ${s.fastTickMs?.median}ms, work ${s.workAvgMs?.median}ms, busy ${s.busyPercent?.median}%, rss ${s.rssMB?.median}MB, attacks ${m.attacks}, kills ${m.kills}, errors ${JSON.stringify(result.botStats.errors)}`,
  );
  console.log(`wrote ${file}`);
  if (result.failures.length > 0) {
    throw new Error(`run is not valid: ${result.failures.join(', ')}`);
  }
}

async function run(opts, cleanup) {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  const resultFile = path.join(RESULTS_DIR, `${opts.label}.json`);
  await preflight(opts, resultFile);

  const context = {
    startedAt: new Date().toISOString(),
    build: buildInfo(),
    devServerUp: !!(await fetchJson(DEV_PORT, '/debug/process')),
  };
  const { server, stats } = await startWorld(opts, cleanup);
  context.warmup = await warmUp(opts);
  const measured = await measure(opts, server, stats, cleanup.started);
  cleanup.stopBots();
  await sleep(5000);

  report(
    writeResult(opts, resultFile, { stats, context, ...measured }),
    resultFile,
  );
}

// Ctrl+C and errors stop the server; a hard kill of this process can't, which is what the pid file is for
function createCleanup() {
  const cleanup = {
    started: [],
    stopBots: () => {
      cleanup.started.forEach(({ stop }) => stop());
      cleanup.started = [];
    },
    stopServer: () => {
      if (cleanup.server && !cleanup.server.exited) cleanup.server.kill();
      if (cleanup.server && fs.existsSync(PID_FILE)) fs.rmSync(PID_FILE);
    },
  };
  process.on('exit', () => cleanup.stopServer());
  process.on('SIGINT', () => {
    cleanup.stopBots();
    cleanup.stopServer();
    process.exit(130);
  });
  return cleanup;
}

async function main() {
  const cleanup = createCleanup();
  try {
    await run(resolveOptions(parseArgs(process.argv.slice(2))), cleanup);
    cleanup.stopServer();
    process.exit(0);
  } catch (e) {
    console.error(`load test failed: ${e.message}`);
    cleanup.stopBots();
    cleanup.stopServer();
    process.exit(1);
  }
}

main();
