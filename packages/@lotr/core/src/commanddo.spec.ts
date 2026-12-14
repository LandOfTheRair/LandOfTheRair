import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MacroCommand } from './command';
import { commandDo } from './commanddo';
import { commandRegistryAdd } from './commandregistry';

const t = vi.hoisted(() => ({ log: [] as unknown[][] }));

vi.mock('@lotr/characters', () => ({
  isDead: (p: { dead?: boolean }) => !!p.dead,
  canAct: (p: { stunned?: boolean }) => !p.stunned,
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: IPlayer, m: { message: string }) =>
    t.log.push(['msg', m.message]),
}));
vi.mock('@lotr/logger', () => ({
  consoleLog: (tag: string, m: string) => t.log.push(['log', tag, m]),
}));

const callbacks = {
  emit: () => {},
  broadcast: () => {},
} as IMacroCommandArgs['callbacks'];

const addCommand = (alias: string, flags: Record<string, boolean> = {}) =>
  commandRegistryAdd({
    aliases: [alias],
    ...flags,
    execute: (_: IPlayer, args: IMacroCommandArgs) =>
      t.log.push(['exec', alias, args]),
  } as unknown as MacroCommand);

type TestPlayer = IPlayer & {
  dead?: boolean;
  stunned?: boolean;
  actionQueue: { fast: (() => void)[]; slow: (() => void)[] };
};

const makePlayer = (over: Partial<TestPlayer> = {}) =>
  ({
    name: 'Hero',
    isGM: false,
    actionQueue: { fast: [], slow: [] },
    ...over,
  }) as TestPlayer;

beforeAll(() => {
  addCommand('look', { canBeInstant: true, canBeFast: true });
  addCommand('ghostly', { canUseWhileDead: true, canBeInstant: true });
  addCommand('@boss', { isGMCommand: true, canBeInstant: true });
  addCommand('fireball', { requiresLearn: true });
});

beforeEach(() => {
  t.log = [];
});

describe('commandDo', () => {
  it('queues plain commands on the slow queue with parsed args', () => {
    const player = makePlayer();
    commandDo(player, { command: 'LOOK', args: 'at  rat' }, callbacks);
    expect(player.actionQueue.slow).toHaveLength(1);
    expect(player.actionQueue.fast).toHaveLength(0);
    player.actionQueue.slow[0]!();
    const args = t.log[0]![2] as IMacroCommandArgs;
    expect(args).toMatchObject({
      stringArgs: 'at  rat',
      arrayArgs: ['at', '', 'rat'],
      objArgs: {},
      calledAlias: 'LOOK',
      spell: '',
    });
    expect(
      (player.actionQueue.slow[0] as unknown as { args: unknown }).args,
    ).toBe(args);
  });

  it('runs instant commands now and queues fast ones', () => {
    const player = makePlayer();
    commandDo(player, { command: '!look', args: { x: 1 } }, callbacks);
    expect(t.log).toHaveLength(1);
    expect((t.log[0]![2] as IMacroCommandArgs).objArgs).toEqual({ x: 1 });
    expect((t.log[0]![2] as IMacroCommandArgs).calledAlias).toBe('look');
    commandDo(player, { command: '~look' }, callbacks);
    expect(player.actionQueue.fast).toHaveLength(1);
    expect(player.actionQueue.slow).toHaveLength(0);
  });

  it('skips instant commands when the player cannot act', () => {
    commandDo(makePlayer({ stunned: true }), { command: '!look' }, callbacks);
    expect(t.log).toEqual([]);
  });

  it('suggests a close command name', () => {
    commandDo(makePlayer(), { command: 'lok' }, callbacks);
    commandDo(makePlayer(), { command: 'qqqqqqqq' }, callbacks);
    expect(t.log).toEqual([
      ['msg', 'Command "lok" does not exist. Did you mean "look"?'],
      ['msg', 'Command "qqqqqqqq" does not exist.'],
    ]);
  });

  it('refuses view-only, dead, prefix and GM cases', () => {
    commandDo(
      makePlayer({ takingOver: {} as never }),
      { command: 'look' },
      callbacks,
    );
    commandDo(makePlayer({ dead: true }), { command: 'look' }, callbacks);
    commandDo(makePlayer(), { command: '!fireball' }, callbacks);
    commandDo(makePlayer(), { command: '~ghostly' }, callbacks);
    commandDo(makePlayer(), { command: '@boss' }, callbacks);
    expect(t.log.map((x) => x[1])).toEqual([
      'You are in view-only mode.',
      "You can't do that while you're dead!",
      'Command fireball cannot be made instant.',
      'Command ghostly cannot be made fast.',
      "You're not a GM.",
    ]);
  });

  it('lets takeover, dead-safe and GM commands through', () => {
    const dead = makePlayer({ dead: true });
    commandDo(dead, { command: '!ghostly' }, callbacks);
    commandDo(
      makePlayer({ takingOver: {} as never }),
      { command: 'look @takeover' },
      callbacks,
    );
    commandDo(
      makePlayer({ isGM: true }),
      { command: '!@boss', args: 'go' },
      callbacks,
    );
    expect(t.log.map((x) => x[0])).toEqual(['exec', 'msg', 'log', 'exec']);
    expect(t.log[2]).toEqual([
      'log',
      'GMCommand',
      'Hero running @boss w/ "go".',
    ]);
  });

  it('marks spells that must be learned', () => {
    const player = makePlayer();
    commandDo(player, { command: 'fireball' }, callbacks);
    player.actionQueue.slow[0]!();
    expect((t.log[0]![2] as IMacroCommandArgs).spell).toBe('fireball');
  });
});
