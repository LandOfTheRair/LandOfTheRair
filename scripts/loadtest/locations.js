const fs = require('fs');
const path = require('path');
const { SERVER_DIR } = require('./lib');

const MAP_DIR = path.join(SERVER_DIR, 'content/_output/maps');

// overworld and dungeon maps with regular (not holiday) spawners, no instanced maps
const MAPS = [
  'Rylt',
  'Yzalt',
  'Frostlands',
  'RisanMines',
  'DedlaenMaze',
  'AncientTree',
  'TowerOfSelen',
  'FrozenCatacombs',
  'DepthsOfMadness',
];

const SKIP_TAGS = /resource|dummy|lair|holiday|town/i;

const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

const objectTile = (o) => ({ x: o.x / 64, y: o.y / 64 - 1 });

const objectTag = (o) =>
  (o.properties ?? []).find?.((p) => p.name === 'tag')?.value ??
  o.properties?.tag;

function blockedTiles(layer) {
  return new Set(
    [
      ...(layer('DenseDecor')?.objects ?? []),
      ...(layer('Interactables')?.objects ?? []),
    ]
      .map(objectTile)
      .map(({ x, y }) => `${x},${y}`),
  );
}

function loadMap(name) {
  const tiled = JSON.parse(
    fs.readFileSync(path.join(MAP_DIR, `${name}.json`), 'utf8'),
  );
  const layer = (n) => tiled.layers.find((l) => l.name === n);
  const blocked = blockedTiles(layer);
  const at = (n, x, y) => layer(n)?.data[y * tiled.width + x];
  const inside = (x, y) =>
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x > 4 &&
    y > 4 &&
    x < tiled.width - 5 &&
    y < tiled.height - 5;
  const walkable = (x, y) =>
    inside(x, y) &&
    !!(at('Terrain', x, y) || at('Floors', x, y)) &&
    !at('Walls', x, y) &&
    !at('Fluids', x, y) &&
    !blocked.has(`${x},${y}`);

  return { tiled, layer, walkable };
}

function spawnerSpots(name, map) {
  return map
    .layer('Spawners')
    .objects.map((o) => ({ ...objectTile(o), tag: objectTag(o), map: name }))
    .filter(
      ({ x, y, tag }) => map.walkable(x, y) && !SKIP_TAGS.test(tag ?? ''),
    );
}

// the walkable tile farthest from every spawner and placed NPC, so nothing should wander into view
function quietSpot(name, map) {
  const sources = [
    ...map.layer('Spawners').objects,
    ...(map.layer('NPCs')?.objects ?? []),
  ].map(objectTile);

  let best = { x: 0, y: 0, gap: -1, map: name };
  for (let y = 0; y < map.tiled.height; y++) {
    for (let x = 0; x < map.tiled.width; x++) {
      if (!map.walkable(x, y)) continue;

      const gap = Math.min(...sources.map((s) => distance(s, { x, y })));
      if (gap > best.gap) best = { x, y, gap, map: name };
    }
  }

  return best;
}

// interleaves maps so consecutive spots land on different maps
function interleave(lists) {
  const out = [];
  for (let i = 0; lists.some((l) => l[i]); i++) {
    lists.forEach((l) => {
      if (l[i]) out.push(l[i]);
    });
  }

  return out;
}

function loadLocations() {
  const maps = MAPS.map((name) => [name, loadMap(name)]);
  const fightSpots = interleave(
    maps.map(([name, map]) => spawnerSpots(name, map)),
  );
  return {
    fightSpots,
    quietSpots: maps.map(([name, map]) => quietSpot(name, map)),
  };
}

module.exports = { loadLocations, MAPS };
