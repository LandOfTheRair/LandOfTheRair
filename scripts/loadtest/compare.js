// Usage: node scripts/loadtest/compare.js <result.json> <result.json> [...]
const fs = require('fs');
const path = require('path');

const METRICS = [
  ['fastTickMs', 'fastTick ms'],
  ['npcTickMs', 'npcTick ms'],
  ['steadyTickMs', 'steadyTick ms'],
  ['slowTickMs', 'slowTick ms'],
  ['spawnerTickMs', 'spawnerTick ms'],
  ['workAvgMs', 'tick work avg ms'],
  ['workP95Ms', 'tick work p95 ms'],
  ['workMaxMs', 'tick work max ms'],
  ['busyPercent', 'busy %'],
  ['messageBusyPercent', 'message busy %'],
  ['processCpuPercent', 'process cpu %'],
  ['rssMB', 'rss MB'],
  ['npcs', 'npcs'],
  ['players', 'players'],
];

const load = (file) => JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));

const pad = (text, width) => String(text).padEnd(width);

function header(results) {
  const rows = [
    ['label', (r) => r.label],
    ['scenario', (r) => `${r.scenario}/${r.behavior} x${r.bots}`],
    [
      'mode',
      (r) =>
        `${r.mode}${r.profiled ? ', profiled' : ''}${r.devServerUp ? ', dev server up' : ''}`,
    ],
    [
      'build',
      (r) =>
        `${r.build.sha.slice(0, 8)}${r.build.dirty ? ` dirty ${r.build.diffHash}` : ''}`,
    ],
    ['windows', (r) => `${r.windows} (+${r.droppedWindows} dropped)`],
  ];
  return rows.map(([name, get]) => [name, ...results.map(get)]);
}

// each cell is the median across windows with the window min..max after it
function metricRows(results) {
  return METRICS.map(([key, name]) => {
    const cells = results.map((r) => {
      const m = r.summary[key];
      return m ? `${m.median} (${m.min}..${m.max})` : '-';
    });
    const first = results[0].summary[key]?.median;
    const last = results.at(-1).summary[key]?.median;
    const change = first
      ? `${(((last - first) / first) * 100).toFixed(1)}%`
      : '-';
    return [name, ...cells, change];
  });
}

function main() {
  const files = process.argv.slice(2);
  if (files.length < 2) {
    console.error(
      'Usage: node scripts/loadtest/compare.js <a.json> <b.json> [...]',
    );
    process.exit(1);
  }

  const results = files.map(load);
  const rows = [...header(results), [], ...metricRows(results)];
  const widths = [];
  rows.forEach((row) =>
    row.forEach(
      (cell, i) => (widths[i] = Math.max(widths[i] ?? 0, String(cell).length)),
    ),
  );
  rows.forEach((row) =>
    console.log(row.map((cell, i) => pad(cell, widths[i] + 2)).join('')),
  );
  console.log('\nlast column: change of the last run against the first');
}

main();
