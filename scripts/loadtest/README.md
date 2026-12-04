# Load Test

Bots log in to a local server, play a scenario, and the game loop's tick profile is sampled while they play. Each run writes one result file, and two result files can be compared.

The bots only connect to 127.0.0.1. By default the load test starts its own server on port 6976 with its own database (`landoftherair2-loadtest`), so the dev server on 6975 and its world are untouched.

## Setup

1. The server is built with `npm run build`, or by the dev server's watcher
1. MongoDB is running (the load test uses `DATABASE_URI` from `apps/server/.env`)
1. A scenario runs with `node scripts/loadtest/run.js <scenario>`

The first run registers the `LoadBotN` accounts and flags them as GM and tester. The test world persists between runs unless it is reset.

## Scenarios

- `tutorial`: 60 bots at the tutorial spawn with no gear, wandering
- `grouped`: 60 bots at one spawner in Rylt, fighting
- `clusters`: 100 bots in groups of 5 at spawners across 9 maps, fighting
- `spread`: 100 bots, each alone at a spawner, across 9 maps, fighting
- `idle`: one bot per map, standing on the tile farthest from any spawner. This is the cost of active maps where nothing happens

Fighting bots wield the Bot Unkillable Saber (their starting sword goes to the left hand) and GM gear. They attack the nearest NPC that isn't friendly, walk toward it when it is out of reach, and wander when nothing is near.

## Options

- `--bots N`, `--seconds S`: override the scenario's bot count and measured time
- `--behavior fight|wander|stand`: override what the bots do
- `--warmup S`: the least time to wait before measuring (default 30). Measuring starts once the NPC count holds steady, up to 240 seconds
- `--label L`: the result file name (default: scenario and time). An existing label needs `--force`
- `--reset`: drop the test database first, for a run from an empty world
- `--profile`: start the server with the inspector and save a CPU profile summary of the game loop worker in the result
- `--attach [port]`: start no server and put the bots on one already running (default 6975), such as the dev server, to watch them from a GM account in the client. The bots play in that server's database, where their accounts are flagged GM and tester and join the GM and TEST guilds. Samples follow that server's profile window (60 seconds unless `TICK_PROFILE_SECONDS` is set). `--reset` and `--profile` don't work with it

## Results

Results are in `scripts/loadtest/results` (not committed), with the server log next to each one. A result holds:

- the build (git SHA, whether the tree was dirty, and the newest `dist` file time)
- whether the dev server was up during the run, since it competes for CPU
- one sample per 10 second profile window, and the median, min and max of each value across windows
- bot counts over the measured windows (messages, wire bytes, attacks, kills, damage taken, deaths), and over the whole run (errors, disconnects, patch failures, bots whose setup failed, attacks by NPC hostility, maps where a bot was attacked, the bot process's own event loop delay)

Windows where fewer players were online than bots are dropped. A run with no valid windows, a disconnected bot, a bot that missed its spot or saber, or a failed profile still writes its result, lists why under `failures`, and exits with an error.

A run stopped with Ctrl+C stops its server. A run killed any other way leaves the server on 6976, and the next run names that server's pid.

## Useful Scripts

```
node scripts/loadtest/run.js grouped
```

This will run 60 fighting bots at one spot on the load test server.

```
node scripts/loadtest/compare.js scripts/loadtest/results/a.json scripts/loadtest/results/b.json
```

This will print two or more results side by side with the change between the first and the last.
