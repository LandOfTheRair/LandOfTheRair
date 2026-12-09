import type { IDynamicEvent } from '@lotr/interfaces';
import { DynamicEventSuccessType, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  worldEventAdd,
  worldEventGetActive,
  worldEventIsActive,
  worldEventStatGet,
  worldEventsGet,
  worldEventsRecalculateStatTotals,
  worldEventsSet,
  worldEventTrackNPCKill,
} from './events';

const makeEvent = (name: string, extra: object = {}) =>
  ({ name, description: '', endsAt: 0, ...extra }) as IDynamicEvent;

const killEvent = (name: string, killNPCs: string[], extra: object = {}) =>
  makeEvent(name, {
    eventData: {
      successMetrics: { type: DynamicEventSuccessType.Kills, killNPCs },
    },
    ...extra,
  });

beforeEach(() => {
  worldEventsSet([]);
  worldEventsRecalculateStatTotals();
});

describe('world events', () => {
  it('sets, gets and adds events', () => {
    const a = makeEvent('A');
    const list = [a];
    worldEventsSet(list);
    expect(worldEventsGet()).toBe(list);
    const b = makeEvent('B');
    worldEventAdd(b);
    expect(worldEventsGet()).toEqual([a, b]);
    expect(list).toEqual([a, b]);
  });

  it('finds an active event by name', () => {
    const a = makeEvent('A');
    worldEventsSet([makeEvent('B'), a, makeEvent('A')]);
    expect(worldEventGetActive('A')).toBe(a);
    expect(worldEventGetActive('C')).toBeUndefined();
  });

  it('only reports names and stats after a recalculation', () => {
    worldEventsSet([makeEvent('A', { statBoost: { [Stat.STR]: 2 } })]);
    expect(worldEventIsActive('A')).toBeUndefined();
    expect(worldEventStatGet(Stat.STR)).toBe(0);
    worldEventsRecalculateStatTotals();
    expect(worldEventIsActive('A')).toBe(true);
    expect(worldEventIsActive('B')).toBeUndefined();
    expect(worldEventStatGet(Stat.STR)).toBe(2);
  });

  it('sums stat boosts across events and resets on recalculation', () => {
    worldEventsSet([
      makeEvent('A', { statBoost: { [Stat.STR]: 2, [Stat.AGI]: 1 } }),
      makeEvent('B', { statBoost: { [Stat.STR]: 3 } }),
      makeEvent('C'),
    ]);
    worldEventsRecalculateStatTotals();
    expect(worldEventStatGet(Stat.STR)).toBe(5);
    expect(worldEventStatGet(Stat.AGI)).toBe(1);
    expect(worldEventStatGet(Stat.INT)).toBe(0);

    worldEventsSet([makeEvent('B', { statBoost: { [Stat.STR]: 3 } })]);
    worldEventsRecalculateStatTotals();
    expect(worldEventStatGet(Stat.STR)).toBe(3);
    expect(worldEventStatGet(Stat.AGI)).toBe(0);
    expect(worldEventIsActive('A')).toBeUndefined();
  });

  it('treats a missing boost value as zero', () => {
    worldEventsSet([
      makeEvent('A', { statBoost: { [Stat.STR]: undefined } }),
      makeEvent('B', { statBoost: { [Stat.STR]: 4 } }),
    ]);
    worldEventsRecalculateStatTotals();
    expect(worldEventStatGet(Stat.STR)).toBe(4);
  });

  it('recalculates with no events list', () => {
    worldEventsSet(undefined as unknown as IDynamicEvent[]);
    expect(() => worldEventsRecalculateStatTotals()).not.toThrow();
  });

  it('counts kills for kill events that list the npc', () => {
    const fresh = killEvent('Fresh', ['orc']);
    const counted = killEvent('Counted', ['orc'], {
      extraData: { totalKills: 2 },
    });
    const started = killEvent('Started', ['orc'], { extraData: {} });
    const other = killEvent('Other', ['elf']);
    const notKills = makeEvent('NotKills', {
      eventData: { successMetrics: { type: 'other', killNPCs: ['orc'] } },
    });
    const plain = makeEvent('Plain');
    worldEventsSet([fresh, counted, started, other, notKills, plain]);

    worldEventTrackNPCKill('orc');
    expect(fresh.extraData).toEqual({ totalKills: 1 });
    expect(counted.extraData).toEqual({ totalKills: 3 });
    expect(started.extraData).toEqual({ totalKills: 1 });
    expect(other.extraData).toBeUndefined();
    expect(notKills.extraData).toBeUndefined();
    expect(plain.extraData).toBeUndefined();
  });
});
