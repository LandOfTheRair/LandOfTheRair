const { fetchJson, sleep } = require('./lib');

const POLL_MS = 2000;

const sum = (list) => list.reduce((a, b) => a + b, 0);

function windowSample(ticks, proc) {
  const section = (name) => ticks.sections?.[name]?.avgMs ?? 0;
  return {
    windowStart: ticks.windowStart,
    ticks: ticks.ticks,
    players: ticks.context?.playersOnline ?? 0,
    activeMaps: ticks.context?.activeMaps ?? 0,
    npcs: ticks.context?.activeMapNPCs ?? 0,
    rssMB: ticks.context?.rssMB ?? 0,
    workAvgMs: ticks.tickWork?.avgMs ?? 0,
    workP95Ms: ticks.tickWork?.p95Ms ?? 0,
    workMaxMs: ticks.tickWork?.maxMs ?? 0,
    busyPercent: ticks.tickWork?.busyPercent ?? 0,
    overruns: ticks.overruns ?? 0,
    fastTickMs: section('fastTick'),
    npcTickMs: section('npcTick'),
    steadyTickMs: section('steadyTick'),
    slowTickMs: section('slowTick'),
    spawnerTickMs: section('spawnerTick'),
    messageBusyPercent: sum(
      Object.values(ticks.messages ?? {}).map((m) => m.busyPercent ?? 0),
    ),
    processCpuPercent: proc?.cpu?.value ?? 0,
  };
}

// windows can straddle the warmup, so the first one seen after it is dropped
async function collectWindows(port, until, expectedPlayers, onWindow) {
  const windows = [];
  let lastStart;
  let first = true;
  while (Date.now() < until) {
    await sleep(POLL_MS);
    const ticks = await fetchJson(port, '/debug/ticks');
    if (!ticks?.tickWork || ticks.windowStart === lastStart) continue;

    lastStart = ticks.windowStart;
    if (first) {
      first = false;
      continue;
    }

    const sample = windowSample(ticks, await fetchJson(port, '/debug/process'));
    sample.valid = sample.players >= expectedPlayers;
    windows.push(sample);
    onWindow?.(sample);
  }

  return windows;
}

// spawners fill maps for minutes after they activate, so measuring starts once the NPC count holds within 2% over 3 windows
async function waitForSteadyWorld(port, minSeconds, maxSeconds) {
  const start = Date.now();
  const counts = [];
  let lastStart;
  await sleep(minSeconds * 1000);
  while (Date.now() - start < maxSeconds * 1000) {
    const ticks = await fetchJson(port, '/debug/ticks');
    if (ticks?.context && ticks.windowStart !== lastStart) {
      lastStart = ticks.windowStart;
      counts.push(ticks.context.activeMapNPCs);
      const recent = counts.slice(-3);
      const spread = Math.max(...recent) - Math.min(...recent);
      if (recent.length === 3 && spread <= Math.max(5, recent[2] * 0.02)) {
        return {
          seconds: Math.round((Date.now() - start) / 1000),
          steady: true,
        };
      }
    }
    await sleep(POLL_MS);
  }

  return { seconds: maxSeconds, steady: false };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length === 0) return 0;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const round = (n) => Math.round(n * 100) / 100;

// medians across windows, with the min and max as the spread
function summarize(windows) {
  const valid = windows.filter((w) => w.valid);
  const keys = Object.keys(valid[0] ?? {}).filter(
    (k) => k !== 'valid' && k !== 'windowStart',
  );
  const summary = {};
  keys.forEach((key) => {
    const values = valid.map((w) => w[key]);
    summary[key] = {
      median: round(median(values)),
      min: round(Math.min(...values)),
      max: round(Math.max(...values)),
    };
  });

  return {
    windows: valid.length,
    droppedWindows: windows.length - valid.length,
    summary,
  };
}

module.exports = { collectWindows, summarize, waitForSteadyWorld };
