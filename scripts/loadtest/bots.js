const {
  HOST,
  PASSWORD,
  botName,
  seededRandom,
  serverRequire,
} = require('./lib');

const WebSocket = serverRequire('ws');
const { applyPatch } = serverRequire('fast-json-patch');

const SABER = 'Bot Unkillable Saber';
const ACTION_MS = 1000;
const STEP_MS = 500;
const GIVE_UP_STEPS = 5;
const SETUP_CHECK_MS = 1000;
const SETUP_TIMEOUT_MS = 30000;

function createStats() {
  return {
    ready: 0,
    messages: 0,
    attacks: 0,
    kills: 0,
    damageTaken: 0,
    deaths: 0,
    patchFailures: 0,
    setupFailures: 0,
    disconnects: 0,
    errors: {},
    attackedOnMap: {},
    attacksByHostility: {},
    levels: [],
  };
}

const countError = (stats, message) => {
  stats.errors[message] = (stats.errors[message] ?? 0) + 1;
};

function openSocket(port, stats) {
  const ws = new WebSocket(`ws://${HOST}:${port}/`);
  ws.on('error', (e) => countError(stats, e.message));
  return ws;
}

const sendTo = (ws, type, data = {}) => {
  if (ws.readyState === 1) ws.send(JSON.stringify({ type, ...data }));
};

const credentials = (id) => ({
  username: botName(id),
  password: PASSWORD,
  email: `loadbot${id}@example.test`,
});

// logs in once (registering if needed) and leaves, so the account exists before it gets flagged
function ensureAccount(port, id, stats) {
  return new Promise((resolve, reject) => {
    const attempt = (mode) => {
      const ws = openSocket(port, stats);
      ws.on('open', () => sendTo(ws, mode, credentials(id)));
      ws.on('message', (raw) => {
        const m = JSON.parse(raw.toString());
        if (m.type === 'Auth:Response:Login') {
          ws.close();
          resolve();
        } else if (m.type === 'error') {
          ws.close();
          if (m.error === 'Username not registered.') {
            attempt('Auth:Emit:Register');
          } else reject(new Error(`${botName(id)}: ${m.error}`));
        }
      });
    };

    attempt('Auth:Emit:Login');
    setTimeout(() => reject(new Error(`${botName(id)}: no login`)), 30000);
  });
}

// character names are letters only
function characterName(id) {
  let s = '';
  let n = id + 26;
  while (n > 0) {
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }

  return `Bot${s}`;
}

const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const clamp = (v, max) => Math.max(-max, Math.min(max, v));

// RtL swaps hands; the starting longsword doesn't fit in the sack, so it ends up in the left hand
function saberCommands(equipment) {
  if (equipment.rightHand?.name === SABER) return [];
  if (equipment.leftHand?.name === SABER) return [['RtL', '']];

  const clearRight = equipment.rightHand ? [['RtL', '']] : [];
  return [...clearRight, ['@item', SABER]];
}

function setupCommands(self, spot) {
  if (!spot) return [];

  return [
    ...saberCommands(self.items?.equipment ?? {}),
    ['@itemmod', 'stats.hp=100000 stats.hpregen=100000'],
    ['@gearup', 'str 50'],
    ['@teleport', `${spot.x} ${spot.y} ${spot.map}`],
  ];
}

function setupProblem(bot) {
  if (!bot.spot) return undefined;
  if (bot.self.map !== bot.spot.map)
    return `on ${bot.self.map}, not ${bot.spot.map}`;

  const right = bot.self.items?.equipment?.rightHand?.name;
  return right === SABER ? undefined : `holding ${right ?? 'nothing'}`;
}

// GM commands wait in the slow action queue, so setup can finish well after the last one is sent
function checkSetup(bot, waited = 0) {
  const problem = setupProblem(bot);
  if (!problem) return;
  if (waited < SETUP_TIMEOUT_MS) {
    setTimeout(() => checkSetup(bot, waited + SETUP_CHECK_MS), SETUP_CHECK_MS);
    return;
  }

  bot.stats.setupFailures++;
  countError(bot.stats, `setup: ${problem}`);
}

// combat messages about other characters reach everyone nearby, so only messages about this bot count
function trackCombat(bot, m) {
  if (m.type !== 'Game:Response:Message') return;

  const { stats } = bot;
  const types = m.messageTypes ?? [];
  if (m.sfx === 'combat-kill' && m.message?.startsWith('You ')) stats.kills++;
  if (/^You (were killed|died)/.test(m.message ?? '')) stats.deaths++;
  if (m.logInfo?.type !== 'damage' || !types.includes('other')) return;

  stats.damageTaken += Math.abs(m.logInfo.damage ?? 0);
  const map = bot.spot?.map ?? 'tutorial';
  stats.attackedOnMap[map] = (stats.attackedOnMap[map] ?? 0) + 1;
}

// the client ignores searchItems ops too, since the server collapses that array
function applyStatePatches(bot, patches) {
  const ops = patches.filter((op) => !op.path.includes('/searchItems'));
  try {
    applyPatch(bot.nearby, ops);
  } catch {
    bot.stats.patchFailures++;
  }
}

function applySelfPatch(bot, m) {
  if (m.player) Object.assign(bot.self, m.player);
  if (!m.patches?.length) return;

  try {
    applyPatch(bot.self, m.patches);
  } catch {
    bot.stats.patchFailures++;
  }
}

function wander(bot) {
  const { rand, offset } = bot;
  const mx = clamp(Math.round(rand() * 4 - 2 - offset.x / 3), 2);
  const my = clamp(Math.round(rand() * 4 - 2 - offset.y / 3), 2);
  offset.x += mx;
  offset.y += my;
  bot.command('~move', `${mx} ${my}`);
}

function pickTarget(bot) {
  const npcs = Object.values(bot.nearby.npcs ?? {}).filter(
    (npc) =>
      npc.hostility !== 'Never' &&
      (npc.hp?.current ?? 1) > 0 &&
      !bot.avoid.has(npc.uuid),
  );

  let best;
  npcs.forEach((npc) => {
    if (!best || distance(bot.self, npc) < distance(bot.self, best)) best = npc;
  });

  return best;
}

// gives up on a target after a few steps that went nowhere, since bots can't see walls
function stepToward(bot, target) {
  const moved = bot.last?.x !== bot.self.x || bot.last?.y !== bot.self.y;
  bot.stuck = target.uuid === bot.targetId && !moved ? bot.stuck + 1 : 0;
  bot.targetId = target.uuid;
  bot.last = { x: bot.self.x, y: bot.self.y };

  if (bot.stuck >= GIVE_UP_STEPS) {
    bot.avoid.add(target.uuid);
    return;
  }

  const dx = clamp(target.x - bot.self.x, 2);
  const dy = clamp(target.y - bot.self.y, 2);
  bot.command('~move', `${dx} ${dy}`);
}

function fight(bot) {
  const target = pickTarget(bot);
  if (!target) return wander(bot);

  if (distance(bot.self, target) > 1) return stepToward(bot, target);

  bot.command('attack', target.uuid);
  bot.stats.attacks++;
  const hostility = target.hostility ?? 'unknown';
  bot.stats.attacksByHostility[hostility] =
    (bot.stats.attacksByHostility[hostility] ?? 0) + 1;
}

const BEHAVIORS = { fight, wander, stand: () => undefined };

function runSetup(bot) {
  const steps = setupCommands(bot.self, bot.spot);
  steps.forEach(([command, args], i) =>
    setTimeout(() => bot.command(command, args), STEP_MS * (i + 1)),
  );

  setTimeout(
    () => {
      bot.stats.ready++;
      bot.stats.levels.push(bot.self.level ?? 0);
      setTimeout(() => checkSetup(bot), SETUP_CHECK_MS);
      const act = BEHAVIORS[bot.behavior];
      const startIn = Math.floor(bot.rand() * ACTION_MS);
      setTimeout(() => {
        bot.timer = setInterval(() => act(bot), ACTION_MS);
      }, startIn);
    },
    STEP_MS * (steps.length + 2),
  );
}

function onLogin(bot, m) {
  if ((m.account?.players ?? []).some(Boolean)) {
    bot.send('Selector:Emit:CharacterPlay', { charSlot: 0 });
    return;
  }

  bot.send('Selector:Emit:CharacterCreate', {
    slot: 0,
    name: characterName(bot.id),
    gender: 'male',
    allegiance: 'Townsfolk',
    baseclass: 'Warrior',
    weapons: 'Swords',
  });
}

function onGameMessage(bot, m) {
  if (m.action === '[Game] Set Player') bot.self = m.player ?? {};
  else if (m.action === '[Game] Patch Player') applySelfPatch(bot, m);
  else if (m.action === '[Game] Patch Player State') {
    applyStatePatches(bot, m.statePatches ?? []);
  } else if (m.action === '[Game] Play Game' && !bot.playing) {
    bot.playing = true;
    // the character arrives right after play starts, and setup reads its hands
    setTimeout(() => runSetup(bot), 1000);
  } else trackCombat(bot, m);
}

function onMessage(bot, raw) {
  const text = raw.toString();
  bot.stats.messages++;
  if (process.env.BOT_DEBUG && bot.id === 0) console.log(text.slice(0, 400));

  const m = JSON.parse(text);
  if (m.type === 'error') countError(bot.stats, m.error);
  else if (m.type === 'Auth:Response:Login') onLogin(bot, m);
  else if (m.action === '[Account] Set Charslot Info') {
    bot.send('Selector:Emit:CharacterPlay', { charSlot: 0 });
  } else onGameMessage(bot, m);
}

function startBot({ id, port, behavior, spot, stats }) {
  const ws = openSocket(port, stats);
  const bot = {
    id,
    behavior,
    spot,
    stats,
    rand: seededRandom(id),
    self: {},
    nearby: {},
    offset: { x: 0, y: 0 },
    avoid: new Set(),
    stuck: 0,
    send: (type, data) => sendTo(ws, type, data),
  };
  bot.command = (command, args) =>
    bot.send('Game:Emit:DoCommand', { command, args });

  ws.on('open', () => bot.send('Auth:Emit:Login', credentials(id)));
  ws.on('message', (raw) => onMessage(bot, raw));
  ws.on('close', () => {
    if (!bot.stopping) stats.disconnects++;
  });
  bot.wireBytes = () => ws._socket?.bytesRead ?? 0;

  const stop = () => {
    bot.stopping = true;
    clearInterval(bot.timer);
    ws.close();
  };
  return { bot, stop };
}

module.exports = { createStats, ensureAccount, startBot };
