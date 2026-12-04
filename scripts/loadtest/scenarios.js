const { MAPS } = require('./locations');

// spot(id, locations) picks where a bot teleports; no spot keeps it at the tutorial spawn without gear
const SCENARIOS = {
  tutorial: {
    bots: 60,
    seconds: 180,
    behavior: 'wander',
    spot: undefined,
  },
  grouped: {
    bots: 60,
    seconds: 180,
    behavior: 'fight',
    spot: (id, loc) => loc.fightSpots[0],
  },
  clusters: {
    bots: 100,
    seconds: 180,
    behavior: 'fight',
    spot: (id, loc) => loc.fightSpots[Math.floor(id / 5)],
  },
  spread: {
    bots: 100,
    seconds: 180,
    behavior: 'fight',
    spot: (id, loc) => loc.fightSpots[id],
  },
  idle: {
    bots: MAPS.length,
    seconds: 180,
    behavior: 'stand',
    spot: (id, loc) => loc.quietSpots[id % loc.quietSpots.length],
  },
};

module.exports = { SCENARIOS };
