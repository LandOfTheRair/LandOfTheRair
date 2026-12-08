import type { ICharacter } from '@lotr/interfaces';
import { GameServerResponse, MessageType } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const world = vi.hoisted(() => ({
  chars: {} as Record<string, any>,
  accounts: new Set<string>(),
  inRange: [] as any[],
  canSee: true,
  sent: [] as { username: string; type: string; data: any }[],
  sounds: [] as { player: any; data: any }[],
}));

vi.mock('@lotr/world', () => ({
  worldCharacterGet: (uuid: string) => world.chars[uuid],
  worldGetMapAndState: () => ({
    state: { getAllPlayersInRange: () => world.inRange },
  }),
  worldPlayersInMap: () => world.inRange,
}));

vi.mock('@lotr/lobby', () => ({
  lobbyGetAccount: (username: string) =>
    world.accounts.has(username) ? {} : undefined,
}));

vi.mock('@lotr/visibility', () => ({
  visibilityCanSee: () => world.canSee,
  visibilityCanSeeThroughStealthOf: () => true,
}));

vi.mock('@lotr/transmission', () => ({
  transmissionSendResponseToAccount: (
    username: string,
    type: string,
    data: any,
  ) => world.sent.push({ username, type, data }),
  transmissionResponseSendPlayer: (player: any, _type: string, data: any) =>
    world.sounds.push({ player, data }),
}));

import {
  messageFormat,
  messageGetSystemObject,
  messageSendLogToPlayer,
  messageSendLogToRadius,
  messageSendBannerAndChatToMap,
  messageSendPrivate,
} from './index';

const char = (name: string, props: Record<string, unknown> = {}) => {
  const c = { name, uuid: name, username: name, x: 0, y: 0, ...props };
  world.chars[name] = c;
  world.accounts.add(name);
  return c as unknown as ICharacter;
};

beforeEach(() => {
  world.chars = {};
  world.accounts = new Set();
  world.inRange = [];
  world.canSee = true;
  world.sent = [];
  world.sounds = [];
});

describe('messageFormat', () => {
  it('names visible characters, hides unseen ones and says yourself', () => {
    const me = char('Me');
    const you = char('You');

    expect(messageFormat(me, '%0 hits %1', [you, me])).toBe(
      'You hits yourself',
    );
    expect(messageFormat(me, '%0 waves', [undefined])).toBe('somebody waves');

    world.canSee = false;
    expect(messageFormat(me, '%0 waves', [you])).toBe('somebody waves');
  });
});

describe('messageSendLogToPlayer', () => {
  it('sends by uuid with a from prefix, and plays sfx', () => {
    char('Me');
    messageSendLogToPlayer('Me', {
      message: 'hi',
      from: 'Bob',
      sfx: 'x' as any,
    });

    expect(world.sent).toHaveLength(1);
    expect(world.sent[0].type).toBe(GameServerResponse.GameLog);
    expect(world.sent[0].data.message).toBe('**Bob**: hi');
    expect(world.sounds).toHaveLength(1);
  });

  it('skips characters without an account or that do not exist', () => {
    const npc = char('Npc');
    world.accounts.delete('Npc');

    messageSendLogToPlayer(npc, { message: 'hi' });
    messageSendLogToPlayer('Ghost', { message: 'hi' });
    expect(world.sent).toHaveLength(0);
  });

  it('copies messages to whoever took over, and mutes the taker', () => {
    const gm = char('Gm');
    const npc = char('Npc', { takenOverBy: gm });
    (gm as any).takingOver = npc;

    messageSendLogToPlayer(npc, { message: 'hello' });
    expect(world.sent.map((s) => [s.username, s.data.message])).toEqual([
      ['Gm', '[as **Npc**] hello'],
      ['Npc', 'hello'],
    ]);

    const types = [MessageType.Miscellaneous];
    messageSendLogToPlayer(gm, { message: 'plain' }, types);
    expect(types).toContain(MessageType.Muted);
  });
});

describe('messageSendLogToRadius', () => {
  it('sends to players in range except the excluded ones', () => {
    world.inRange = [char('A'), char('B'), char('C')];
    world.accounts.delete('C');

    messageSendLogToRadius({ x: 0, y: 0, map: 'm' }, 4, {
      message: 'boom',
      except: ['B'],
    });
    expect(world.sent.map((s) => s.username)).toEqual(['A']);
  });
});

describe('messageSendBannerAndChatToMap', () => {
  it('sends a banner then a chat line to everyone in the map', () => {
    world.inRange = [char('A'), char('B')];
    messageSendBannerAndChatToMap('m', { message: 'wave' });

    expect(world.sent.map((s) => [s.username, s.data.messageTypes[0]])).toEqual(
      [
        ['A', MessageType.Banner],
        ['B', MessageType.Banner],
        ['A', MessageType.Miscellaneous],
        ['B', MessageType.Miscellaneous],
      ],
    );
  });
});

describe('messageSendPrivate', () => {
  it('logs to both sides', () => {
    const a = char('A');
    const b = char('B');
    messageSendPrivate(a, b, 'psst');

    expect(world.sent.map((s) => [s.username, s.data.message])).toEqual([
      ['B', 'from **A**: psst'],
      ['A', 'to **B**: psst'],
    ]);
  });
});

it('builds a system chat message', () => {
  expect(messageGetSystemObject('hey')).toMatchObject({
    from: '★System',
    message: 'hey',
  });
});
