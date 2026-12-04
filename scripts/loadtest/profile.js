const { HOST, serverRequire, sleep } = require('./lib');

const WebSocket = serverRequire('ws');

const INSPECT_PORT = 9230;

function inspectorSession(url) {
  const ws = new WebSocket(url);
  const pending = {};
  const workers = [];
  const workerPending = {};
  let id = 0;
  let workerId = 0;

  ws.on('message', (raw) => {
    const m = JSON.parse(raw.toString());
    if (m.id && pending[m.id]) return pending[m.id](m.result);
    if (m.method === 'NodeWorker.attachedToWorker') {
      workers.push(m.params.sessionId);
    }
    if (m.method === 'NodeWorker.receivedMessageFromWorker') {
      const inner = JSON.parse(m.params.message);
      if (inner.id && workerPending[inner.id])
        workerPending[inner.id](inner.result);
    }
  });

  const call = (method, params = {}) =>
    new Promise((resolve) => {
      pending[++id] = resolve;
      ws.send(JSON.stringify({ id, method, params }));
    });

  const workerCall = (sessionId, method, params = {}) =>
    new Promise((resolve) => {
      workerPending[++workerId] = resolve;
      call('NodeWorker.sendMessageToWorker', {
        sessionId,
        message: JSON.stringify({ id: workerId, method, params }),
      });
    });

  const opened = new Promise((resolve) => ws.on('open', resolve));
  return { ws, opened, call, workerCall, workers };
}

const isGameLoop = (profile) =>
  profile.nodes.some((n) =>
    /helpers[\\/]core[\\/]Game\.js$/.test(n.callFrame.url),
  );

async function profileWorker(session, worker, interval) {
  await session.workerCall(worker, 'Profiler.enable');
  await session.workerCall(worker, 'Profiler.setSamplingInterval', {
    interval,
  });
  await session.workerCall(worker, 'Profiler.start');
}

// inspector attach order doesn't follow worker creation, so every worker is profiled and the game loop is picked by its code
async function profileGameWorker(seconds) {
  const res = await fetch(`http://${HOST}:${INSPECT_PORT}/json/list`);
  const [target] = await res.json();
  const session = inspectorSession(target.webSocketDebuggerUrl);
  await session.opened;

  await session.call('NodeWorker.enable', { waitForDebuggerOnStart: false });
  await sleep(1000);
  await Promise.all(session.workers.map((w) => profileWorker(session, w, 500)));
  await sleep(seconds * 1000);
  const results = await Promise.all(
    session.workers.map((w) => session.workerCall(w, 'Profiler.stop')),
  );
  session.ws.close();

  const game = results.map((r) => r.profile).find(isGameLoop);
  if (!game) throw new Error('No profiled worker ran the game loop');
  return game;
}

const label = (node) => {
  const f = node.callFrame;
  const file = (f.url || '').replace(
    /^.*[\\/](packages|apps|node_modules)[\\/]/,
    '$1/',
  );
  return `${f.functionName || '(anon)'} ${file}:${f.lineNumber + 1}`;
};

function sampleCounts(profile) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  profile.nodes.forEach((n) =>
    (n.children ?? []).forEach((c) => parent.set(c, n.id)),
  );

  const self = new Map();
  const inclusive = new Map();
  const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  profile.samples.forEach((id) => {
    add(self, label(nodes.get(id)));
    const seen = new Set();
    for (let cur = id; cur !== undefined; cur = parent.get(cur)) {
      seen.add(label(nodes.get(cur)));
    }
    seen.forEach((l) => add(inclusive, l));
  });

  return { self, inclusive };
}

// top functions by self time and by inclusive time, as percentages of samples
function summarizeProfile(profile, top = 30) {
  const { self, inclusive } = sampleCounts(profile);
  const total = profile.samples.length;
  const list = (map) =>
    [...map]
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([name, count]) => ({
        name,
        percent: Math.round((count / total) * 1000) / 10,
      }));

  return { samples: total, self: list(self), inclusive: list(inclusive) };
}

module.exports = { INSPECT_PORT, profileGameWorker, summarizeProfile };
