import type { ICharacter } from '@lotr/interfaces';
import { GameAction, GameServerResponse } from '@lotr/interfaces';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  log: [] as unknown[],
  accounts: new Set<string>(),
}));

vi.mock('@lotr/discord', () => ({
  discordChatSend: (from: string, message: string) =>
    state.log.push(`discord:${from}:${message}`),
  discordSystemBroadcast: (message: string) =>
    state.log.push(`discordSystem:${message}`),
}));
vi.mock('@lotr/lobby', () => ({
  lobbyGetAccount: (username: string) =>
    state.accounts.has(username) ? {} : undefined,
}));
vi.mock('@lotr/transmission', () => ({
  wsBroadcast: (data: unknown) => state.log.push(data),
}));

import {
  messageChatBroadcast,
  messageChatSend,
  messageSystemBroadcast,
} from './chat';

const chat = (from: string, message: string, source: string) => [
  {
    action: GameAction.ChatAddMessage,
    timestamp: 1000,
    message,
    from,
    source,
  },
  { type: GameServerResponse.Chat, timestamp: 1000, message, from, source },
];

beforeEach(() => {
  state.log = [];
  state.accounts = new Set();
  vi.spyOn(Date, 'now').mockReturnValue(1000);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('messageChatSend', () => {
  it('broadcasts trimmed game chat and relays it to discord', () => {
    messageChatSend('Bob', '  hi  ');
    expect(state.log).toEqual([...chat('Bob', 'hi', ''), 'discord:Bob:hi']);
  });

  it('ignores blank messages', () => {
    messageChatSend('Bob', '   ');
    expect(state.log).toEqual([]);
  });

  it('marks discord chat by verification without relaying it back', () => {
    messageChatSend('Al', 'yo', true);
    messageChatSend('Al', 'yo', true, true);
    expect(state.log).toEqual([
      ...chat('Al', 'yo', 'Discord'),
      ...chat('Al', 'yo', 'ᐎDiscord'),
    ]);
  });

  it('never marks system messages as discord', () => {
    messageChatSend('★System', 'up', true, true);
    expect(state.log).toEqual(chat('★System', 'up', ''));
  });
});

describe('messageSystemBroadcast', () => {
  it('sends a system message in game and to discord', () => {
    messageSystemBroadcast('reboot');
    expect(state.log).toEqual([
      ...chat('★System', 'reboot', ''),
      'discordSystem:reboot',
    ]);
  });
});

describe('messageChatBroadcast', () => {
  it('sends chat as the player account only when logged in', () => {
    const player = { username: 'bob' } as unknown as ICharacter;
    messageChatBroadcast(player, 'hi');
    expect(state.log).toEqual([]);

    state.accounts.add('bob');
    messageChatBroadcast(player, 'hi');
    expect(state.log).toEqual([...chat('bob', 'hi', ''), 'discord:bob:hi']);
  });
});
