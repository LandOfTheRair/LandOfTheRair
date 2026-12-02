import { describe, expect, it } from 'vitest';
import { TickProfiler, tickProfilerFormat } from './tickprofiler';

function makeClock(start = 1000) {
  let t = start;
  return {
    now: () => t,
    advance: (ms: number) => {
      t += ms;
    },
  };
}

describe('TickProfiler', () => {
  it('records tick work and intervals', () => {
    const clock = makeClock();
    const p = new TickProfiler({ now: clock.now, expectedIntervalMs: 100 });

    for (let i = 0; i < 3; i++) {
      p.tickStart();
      clock.advance(10);
      p.tickEnd();
      clock.advance(100);
    }

    const s = p.snapshot();
    expect(s.ticks).toBe(3);
    expect(s.tickWork.count).toBe(3);
    expect(s.tickWork.avgMs).toBe(10);
    expect(s.tickInterval.count).toBe(2);
    expect(s.tickInterval.avgMs).toBe(110);
    expect(s.tickInterval).not.toHaveProperty('busyPercent');
    expect(s.overruns).toBe(0);
  });

  it('counts overruns when the interval exceeds the budget', () => {
    const clock = makeClock();
    const p = new TickProfiler({
      now: clock.now,
      expectedIntervalMs: 100,
      overrunFactor: 1.5,
    });

    p.tickStart();
    clock.advance(400);
    p.tickEnd();
    p.tickStart();
    p.tickEnd();

    expect(p.snapshot().overruns).toBe(1);
  });

  it('times sections and still records when they throw', () => {
    const clock = makeClock();
    const p = new TickProfiler({ now: clock.now });

    const result = p.time('a', () => {
      clock.advance(5);
      return 42;
    });
    expect(result).toBe(42);

    expect(() =>
      p.time('b', () => {
        clock.advance(7);
        throw new Error('boom');
      }),
    ).toThrow('boom');

    const s = p.snapshot();
    expect(s.sections.a!.totalMs).toBe(5);
    expect(s.sections.b!.totalMs).toBe(7);
  });

  it('computes percentiles, max and busy percent', () => {
    const clock = makeClock(0);
    const p = new TickProfiler({ now: clock.now });

    for (let i = 1; i <= 100; i++) p.recordMessage('DoCommand', i);
    clock.advance(10_000);

    const m = p.snapshot().messages.DoCommand!;
    expect(m.count).toBe(100);
    expect(m.p50Ms).toBe(50);
    expect(m.p95Ms).toBe(95);
    expect(m.p99Ms).toBe(99);
    expect(m.maxMs).toBe(100);
    expect(m.avgMs).toBe(50.5);
    // 5050ms of work across a 10s window
    expect(m.busyPercent).toBe(50.5);
  });

  it('caps stored samples but keeps exact count/total/max', () => {
    // random near 1 means the reservoir never replaces once full
    const p = new TickProfiler({ maxSamplesPerKey: 10, random: () => 0.99 });
    for (let i = 0; i < 1000; i++) p.recordSection('x', 1);
    p.recordSection('x', 500);

    const s = p.snapshot().sections.x!;
    expect(s.count).toBe(1001);
    expect(s.totalMs).toBe(1500);
    expect(s.maxMs).toBe(500);

    // the outlier was not sampled, so percentiles reflect only the reservoir
    expect(s.p99Ms).toBe(1);
  });

  it('replaces reservoir samples once full', () => {
    // random of 0 always replaces slot 0
    const p = new TickProfiler({ maxSamplesPerKey: 2, random: () => 0 });
    p.recordSection('x', 1);
    p.recordSection('x', 2);
    p.recordSection('x', 300);

    const s = p.snapshot().sections.x!;
    expect(s.p50Ms).toBe(2);
    expect(s.p99Ms).toBe(300);
  });

  it('ignores tickEnd without a matching tickStart', () => {
    const p = new TickProfiler();
    p.tickEnd();
    expect(p.snapshot().ticks).toBe(0);
    expect(p.snapshot().tickWork.count).toBe(0);
  });

  it('returns zeroed stats for an empty window', () => {
    const clock = makeClock();
    const p = new TickProfiler({ now: clock.now });
    const s = p.snapshot();
    expect(s.windowMs).toBe(0);
    expect(s.tickWork).toEqual({
      count: 0,
      totalMs: 0,
      avgMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      maxMs: 0,
      busyPercent: 0,
    });
  });

  it('reset clears buckets but keeps interval continuity', () => {
    const clock = makeClock();
    const p = new TickProfiler({ now: clock.now });

    p.tickStart();
    p.tickEnd();
    p.recordSection('a', 1);
    p.reset();

    clock.advance(100);
    p.tickStart();
    p.tickEnd();

    const s = p.snapshot({ playersOnline: 3 });
    expect(s.sections).toEqual({});
    expect(s.ticks).toBe(1);
    // the interval spans the reset, measured from the pre-reset tick start
    expect(s.tickInterval.count).toBe(1);
    expect(s.tickInterval.avgMs).toBe(100);
    expect(s.windowMs).toBe(100);
    expect(s.context.playersOnline).toBe(3);
  });

  it('formats a readable summary line', () => {
    const clock = makeClock();
    const p = new TickProfiler({ now: clock.now });
    p.tickStart();
    p.time('npcTick', () => clock.advance(20));
    p.tickEnd();

    const line = tickProfilerFormat(p.snapshot({ playersOnline: 5 }));
    expect(line).toContain('ticks=1');
    expect(line).toContain('npcTick=20/20/20');
    expect(line).toContain('playersOnline=5');
  });
});
