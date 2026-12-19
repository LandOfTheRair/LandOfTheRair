import { rngDungeonGenerate } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer, IServerGame } from '@lotr/interfaces';
import { beforeEach, expect, it, vi } from 'vitest';
import { GMResetDungeon } from './resetdungeon';

const config = { name: 'Solokar' };

const t = vi.hoisted(() => ({ messages: [] as string[] }));

vi.mock('@lotr/content', () => ({
  coreRNGDungeonConfig: () => ({ dungeonConfigs: [config] }),
}));
vi.mock('@lotr/core', () => ({
  MacroCommand: class {
    game: unknown;
    constructor(serverGame: unknown) {
      this.game = serverGame;
    }
    sendMessage(_: unknown, message: string) {
      t.messages.push(message);
    }
  },
  rngDungeonGenerate: vi.fn(),
  worldGetMapAndState: () => ({}),
}));

const game = {} as IServerGame;

beforeEach(() => {
  vi.mocked(rngDungeonGenerate).mockClear();
  t.messages = [];
});

it.each([
  ['Solokar', undefined, "today's seed"],
  ['Solokar abc', undefined, "today's seed"],
  ['Solokar ', undefined, "today's seed"],
  ['Solokar 42', 42, 'seed "42"'],
  ['Solokar  42', 42, 'seed "42"'],
  ['Solokar 0', 0, 'seed "0"'],
])('resets with the right seed for "%s"', (stringArgs, seed, label) => {
  new GMResetDungeon(game).execute(
    {} as IPlayer,
    { stringArgs } as IMacroCommandArgs,
  );

  expect(rngDungeonGenerate).toHaveBeenCalledExactlyOnceWith(
    game,
    config,
    seed,
  );
  expect(t.messages).toEqual([`Resetting Solokar with ${label}.`]);
});
