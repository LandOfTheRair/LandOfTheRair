import type { IAccount, IDynamicEvent } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import {
  worldEventIsActive,
  worldEventStatGet,
  worldEventsGet,
  worldEventsRecalculateStatTotals,
  worldEventsSet,
} from '@lotr/world';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dynamicEventFestivalStart,
  dynamicEventStart,
  dynamicEventUpdate,
} from './dynamicevents';

const state = vi.hoisted(() => ({
  log: [] as unknown[],
  refs: {} as Record<string, Record<string, unknown>>,
}));

vi.mock('@lotr/db', () => ({
  DynamicEvent: class {
    name = '';
    description = '';
    endsAt = 0;
    statBoost = {};
    extraData = {};
  },
  ObjectId: class {
    id = 'oid';
  },
  dbSave: (e: IDynamicEvent) => state.log.push(`save:${e.name}`),
  dbPrepareForTransmission: (e: IDynamicEvent) => ({ sent: e.name }),
}));
vi.mock('@lotr/transmission', () => ({
  wsBroadcast: (data: unknown) => state.log.push(data),
}));
vi.mock('@lotr/messages', () => ({
  messageSystemBroadcast: (msg: string) => state.log.push(`system:${msg}`),
}));
vi.mock('@lotr/content', () => ({
  eventGet: (name: string) => state.refs[name],
}));

const created = (name: string) => ({
  action: GameAction.EventCreate,
  event: { sent: name },
});

const account = { username: 'bob' } as IAccount;

beforeEach(() => {
  state.log = [];
  state.refs = {};
  worldEventsSet([]);
  worldEventsRecalculateStatTotals();
  vi.spyOn(Date, 'now').mockReturnValue(1000);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('dynamicEventStart', () => {
  it('adds, saves and broadcasts a new event', () => {
    dynamicEventStart({
      name: 'Fest',
      description: 'd',
      endsAt: 5,
      statBoost: { xpBonusPercent: 10 },
    } as IDynamicEvent);
    const [event] = worldEventsGet() as (IDynamicEvent & { _id: unknown })[];
    expect(event).toMatchObject({ name: 'Fest', endsAt: 5, extraData: {} });
    expect(event._id).toEqual({ id: 'oid' });
    expect(worldEventIsActive('Fest')).toBe(true);
    expect(worldEventStatGet('xpBonusPercent' as never)).toBe(10);
    expect(state.log).toEqual(['save:Fest', created('Fest')]);
  });

  it('updates an event that is already active', () => {
    dynamicEventStart({ name: 'Fest', endsAt: 5 } as IDynamicEvent);
    const [event] = worldEventsGet();
    state.log = [];
    dynamicEventStart({ name: 'Fest', endsAt: 9 } as IDynamicEvent);
    expect(worldEventsGet()).toEqual([event]);
    expect(event.endsAt).toBe(9);
    expect(state.log).toEqual(['save:Fest', created('Fest')]);
  });

  it('announces the start message of a known event ref', () => {
    state.refs['Ref'] = { startMessage: 'ref start' };
    state.refs['Quiet'] = {};
    dynamicEventStart({ name: 'A', eventRef: 'Ref' } as IDynamicEvent);
    dynamicEventStart({
      name: 'B',
      eventRef: 'Ref',
      eventData: { startMessage: 'own start' },
    } as IDynamicEvent);
    dynamicEventStart({ name: 'C', eventRef: 'Quiet' } as IDynamicEvent);
    dynamicEventStart({
      name: 'D',
      eventRef: 'Missing',
      eventData: { startMessage: 'nope' },
    } as IDynamicEvent);
    expect(
      state.log.filter((x) => typeof x === 'string' && x.startsWith('system')),
    ).toEqual(['system:ref start', 'system:own start']);
  });
});

describe('dynamicEventUpdate', () => {
  it('ignores events that are not active', () => {
    dynamicEventUpdate({ name: 'Nope' } as IDynamicEvent);
    expect(state.log).toEqual([]);
  });

  it('merges, saves, broadcasts and recalculates stats', () => {
    dynamicEventStart({ name: 'Fest', statBoost: { a: 1 } } as never);
    state.log = [];
    dynamicEventUpdate({ name: 'Fest', statBoost: { a: 4 } } as never);
    expect(worldEventStatGet('a' as never)).toBe(4);
    expect(state.log).toEqual(['save:Fest', created('Fest')]);
  });
});

describe('dynamicEventFestivalStart', () => {
  const festival = { name: 'Fest', stats: { xpBonusPercent: 5 } } as never;

  it('starts a six hour festival', () => {
    dynamicEventFestivalStart(account, festival);
    expect(worldEventsGet()[0]).toMatchObject({
      name: 'Fest',
      description: 'A Player-started festival!',
      endsAt: 1000 + 6 * 3600 * 1000,
      statBoost: { xpBonusPercent: 5 },
    });
    expect(state.log.at(-1)).toBe('system:bob started the Fest for 6 hours!');
  });

  it('extends a running festival by six hours', () => {
    dynamicEventFestivalStart(account, festival);
    state.log = [];
    dynamicEventFestivalStart(account, festival);
    expect(worldEventsGet()).toHaveLength(1);
    expect(worldEventsGet()[0].endsAt).toBe(1000 + 12 * 3600 * 1000);
    expect(state.log).toEqual([
      'save:Fest',
      created('Fest'),
      'system:bob extended the Fest by 6 hours!',
    ]);
  });
});
