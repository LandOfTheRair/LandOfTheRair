import type { IParty, IPartyMember, IPlayer } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import type { LoggerTimer } from 'logger-timer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  partyBreak,
  partyJoin,
  partyKick,
  partyLeave,
  partyMessageSend,
  partyTick,
} from './party';

const t = vi.hoisted(() => ({
  log: [] as unknown[],
  parties: {} as Record<string, IParty>,
  members: {} as Record<string, IPartyMember>,
  players: {} as Record<string, IPlayer>,
}));

vi.mock('@lotr/world', () => ({
  worldPartyGet: (name: string) => t.parties[name],
  worldPartyMemberAdd: (m: IPartyMember) => {
    t.log.push({ memberAdd: m });
    t.members[m.username] = m;
  },
  worldPartyMemberFromPlayer: (p: IPlayer, partyName: string) => ({
    username: p.username,
    partyName,
    hp: p.hp,
  }),
  worldPartyMemberGet: (u: string) => t.members[u],
  worldPartyMemberRemove: (m: IPartyMember) => {
    t.log.push({ memberRemove: m.username });
    delete t.members[m.username];
  },
  worldPartyMemberUsernames: () => Object.keys(t.members),
  worldPartyNames: () => Object.keys(t.parties),
  worldPartyRecalculateLevels: (p: IParty) =>
    t.log.push({ recalc: p.name, members: [...p.members] }),
  worldPartyRemove: (p: IParty) => {
    t.log.push({ partyRemove: p.name });
    delete t.parties[p.name];
  },
  worldPlayerGet: (u: string) => t.players[u],
}));
vi.mock('@lotr/transmission', () => ({
  wsSendToSocket: (u: string, data: unknown) =>
    t.log.push({ ws: u, data: JSON.parse(JSON.stringify(data)) }),
}));
vi.mock('@lotr/ground', () => ({
  groundsPartyRemove: (name: string) => t.log.push({ groundRemove: name }),
}));
vi.mock('@lotr/messages', () => ({
  messageSendSimple: (p: IPlayer, msg: string) =>
    t.log.push({ to: p.username, msg }),
}));
vi.mock('./agro', () => ({
  agroClear: (a: IPlayer, b: IPlayer) =>
    t.log.push({ agroClear: [a.username, b.username] }),
}));

const makePlayer = (username: string, over: Record<string, unknown> = {}) =>
  ({
    username,
    name: username.toUpperCase(),
    hp: 10,
    partyName: '',
    ...over,
  }) as unknown as IPlayer;

const addParty = (name: string, members: string[]) => {
  t.parties[name] = { name, members: [...members] } as IParty;
  members.forEach((u) => {
    t.members[u] = { username: u, partyName: name } as IPartyMember;
    t.players[u] = makePlayer(u, { partyName: name });
  });
};

const ofType = (key: string) => t.log.filter((x) => key in (x as object));

beforeEach(() => {
  Object.assign(t, { log: [], parties: {}, members: {}, players: {} });
});

describe('partyTick', () => {
  it('refreshes online members, then sends each party and recalculates', () => {
    addParty('P', ['a', 'b']);
    delete t.players.b;
    (t.players.a as unknown as { hp: number }).hp = 42;
    const timer = {
      startTimer: (k: string) => t.log.push({ start: k }),
      stopTimer: (k: string) => t.log.push({ stop: k }),
    } as unknown as LoggerTimer;
    vi.spyOn(Date, 'now').mockReturnValue(77);
    partyTick(timer);
    vi.restoreAllMocks();
    const members = {
      a: { username: 'a', partyName: 'P', hp: 42 },
      b: { username: 'b', partyName: 'P' },
    };
    const party = { name: 'P', members: ['a', 'b'] };
    expect(t.log).toEqual([
      { start: 'party-77' },
      { memberAdd: members.a },
      {
        ws: 'a',
        data: { action: GameAction.PartyUpdate, party, partyMembers: members },
      },
      {
        ws: 'b',
        data: { action: GameAction.PartyUpdate, party, partyMembers: members },
      },
      { recalc: 'P', members: ['a', 'b'] },
      { stop: 'party-77' },
    ]);
  });
});

describe('partyJoin', () => {
  it('adds the joiner, announces them and clears agro both ways', () => {
    addParty('P', ['a']);
    const joiner = makePlayer('j');
    t.players.j = joiner;
    partyJoin(joiner, 'P');
    expect(t.parties.P!.members).toEqual(['a', 'j']);
    expect(joiner.partyName).toBe('P');
    expect(t.log).toEqual([
      { memberAdd: { username: 'j', partyName: 'P', hp: 10 } },
      { to: 'a', msg: 'J has joined the party.' },
      { to: 'j', msg: 'J has joined the party.' },
      { agroClear: ['j', 'a'] },
      { agroClear: ['a', 'j'] },
      { agroClear: ['j', 'j'] },
      { agroClear: ['j', 'j'] },
      { recalc: 'P', members: ['a', 'j'] },
    ]);
  });

  it('ignores missing parties and skips offline members', () => {
    partyJoin(makePlayer('j'), 'Nope');
    expect(t.log).toEqual([]);
    addParty('P', ['a']);
    delete t.players.a;
    partyJoin(makePlayer('j'), 'P');
    expect(ofType('to')).toEqual([]);
    expect(ofType('agroClear')).toEqual([]);
  });
});

describe('partyLeave', () => {
  it('removes the leaver, tells them and announces it', () => {
    addParty('P', ['a', 'b']);
    const leaver = t.players.a!;
    partyLeave(leaver);
    expect(leaver.partyName).toBe('');
    expect(t.log).toEqual([
      { memberRemove: 'a' },
      {
        ws: 'a',
        data: {
          action: GameAction.PartyUpdate,
          party: null,
          partyMembers: null,
        },
      },
      { to: 'b', msg: 'A left the party.' },
      { recalc: 'P', members: ['b'] },
    ]);
  });

  it('removes an emptied party and can stay quiet', () => {
    addParty('P', ['a']);
    partyLeave(t.players.a!, false);
    expect(ofType('partyRemove')).toEqual([{ partyRemove: 'P' }]);
    expect(ofType('groundRemove')).toEqual([{ groundRemove: 'P' }]);
    expect(ofType('to')).toEqual([]);
    expect(ofType('recalc')).toEqual([{ recalc: 'P', members: [] }]);
  });

  it('needs a membership and a party', () => {
    partyLeave(makePlayer('x'));
    t.members.y = { username: 'y', partyName: 'Gone' } as IPartyMember;
    partyLeave(makePlayer('y'));
    expect(t.log).toEqual([]);
  });
});

describe('partyKick', () => {
  it('removes the member and announces it to the rest', () => {
    addParty('P', ['a', 'b']);
    const kicked = t.players.b!;
    partyKick(kicked);
    expect(kicked.partyName).toBe('');
    expect(t.parties.P!.members).toEqual(['a']);
    expect(t.log).toEqual([
      { memberRemove: 'b' },
      {
        ws: 'b',
        data: {
          action: GameAction.PartyUpdate,
          party: null,
          partyMembers: null,
        },
      },
      { to: 'a', msg: 'B was kicked from the party.' },
      { recalc: 'P', members: ['a'] },
    ]);
  });

  it('keeps an emptied party and needs a membership', () => {
    addParty('P', ['a']);
    partyKick(t.players.a!);
    expect(t.parties.P).toBeDefined();
    t.log = [];
    partyKick(makePlayer('x'));
    t.members.y = { username: 'y', partyName: 'Gone' } as IPartyMember;
    partyKick(makePlayer('y'));
    expect(t.log).toEqual([]);
  });
});

describe('partyBreak', () => {
  it('announces the break, then removes every online member quietly', () => {
    addParty('P', ['a', 'b', 'c']);
    delete t.players.b;
    partyBreak(t.players.a!);
    expect(ofType('to')).toEqual([
      { to: 'a', msg: 'P was broken up.' },
      { to: 'c', msg: 'P was broken up.' },
    ]);
    expect(ofType('memberRemove')).toEqual([
      { memberRemove: 'a' },
      { memberRemove: 'c' },
    ]);
    expect(t.parties.P).toBeDefined();
  });

  it('walks every member and removes the emptied party once', () => {
    addParty('P', ['a', 'b', 'c']);
    partyBreak(t.players.a!);
    expect(ofType('memberRemove')).toEqual([
      { memberRemove: 'a' },
      { memberRemove: 'b' },
      { memberRemove: 'c' },
    ]);
    expect(ofType('partyRemove')).toEqual([{ partyRemove: 'P' }]);
    expect(ofType('groundRemove')).toEqual([{ groundRemove: 'P' }]);
    expect(
      ofType('to').every(
        (x) => (x as { msg: string }).msg === 'P was broken up.',
      ),
    ).toBe(true);
  });

  it('needs a membership and a party', () => {
    partyBreak(makePlayer('x'));
    t.members.y = { username: 'y', partyName: 'Gone' } as IPartyMember;
    partyBreak(makePlayer('y'));
    expect(t.log).toEqual([]);
  });
});

describe('partyMessageSend', () => {
  it('messages online members', () => {
    addParty('P', ['a', 'b']);
    delete t.players.a;
    partyMessageSend(t.parties.P!, 'hello');
    expect(t.log).toEqual([{ to: 'b', msg: 'hello' }]);
  });
});
