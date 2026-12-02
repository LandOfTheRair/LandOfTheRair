import { performance } from 'perf_hooks';

export interface TickProfilerStat {
  count: number;
  totalMs: number;
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;

  // share of the window's wall-clock time spent here (0-100)
  busyPercent: number;
}

// intervals are wall-clock gaps, so a busy percent is meaningless for them
export type TickProfilerIntervalStat = Omit<TickProfilerStat, 'busyPercent'>;

export interface TickProfilerSummary {
  windowStart: number;
  windowMs: number;
  expectedIntervalMs: number;

  ticks: number;

  // the time spent doing work inside a tick
  tickWork: TickProfilerStat;

  // the time between the start of consecutive ticks (ideally == expectedIntervalMs)
  tickInterval: TickProfilerIntervalStat;

  // ticks whose interval exceeded expectedIntervalMs * overrunFactor
  overruns: number;

  // per game loop section (fastTick, npcTick, ...)
  sections: Record<string, TickProfilerStat>;

  // inbound messages handled between ticks, keyed by message type (synchronous portion only)
  messages: Record<string, TickProfilerStat>;

  // arbitrary gauges (players online, active maps, npcs, ...)
  context: Record<string, number>;
}

export interface TickProfilerOptions {
  expectedIntervalMs?: number;
  overrunFactor?: number;
  maxSamplesPerKey?: number;
  now?: () => number;
  random?: () => number;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

class StatBucket {
  public count = 0;
  public totalMs = 0;
  public maxMs = 0;
  public samples: number[] = [];

  constructor(
    private maxSamples: number,
    private random: () => number,
  ) {}

  public add(ms: number) {
    this.count++;
    this.totalMs += ms;
    if (ms > this.maxMs) this.maxMs = ms;

    // reservoir sampling keeps percentiles unbiased once we hit the cap
    if (this.samples.length < this.maxSamples) {
      this.samples.push(ms);
      return;
    }

    const idx = Math.floor(this.random() * this.count);
    if (idx < this.maxSamples) this.samples[idx] = ms;
  }

  public summarize(windowMs: number): TickProfilerStat {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const pct = (p: number) => {
      if (sorted.length === 0) return 0;
      const idx = Math.min(
        sorted.length - 1,
        Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
      );
      return sorted[idx]!;
    };

    return {
      count: this.count,
      totalMs: round(this.totalMs),
      avgMs: round(this.count ? this.totalMs / this.count : 0),
      p50Ms: round(pct(50)),
      p95Ms: round(pct(95)),
      p99Ms: round(pct(99)),
      maxMs: round(this.maxMs),
      busyPercent: round(windowMs > 0 ? (this.totalMs / windowMs) * 100 : 0),
    };
  }
}

export class TickProfiler {
  private readonly expectedIntervalMs: number;
  private readonly overrunFactor: number;
  private readonly maxSamples: number;
  private readonly now: () => number;
  private readonly random: () => number;

  private windowStart: number;
  private ticks = 0;
  private overruns = 0;
  private lastTickStart?: number;
  private currentTickStart?: number;

  private tickWork!: StatBucket;
  private tickInterval!: StatBucket;
  private sections: Record<string, StatBucket> = {};
  private messages: Record<string, StatBucket> = {};

  constructor(opts: TickProfilerOptions = {}) {
    this.expectedIntervalMs = opts.expectedIntervalMs ?? 100;
    this.overrunFactor = opts.overrunFactor ?? 1.5;
    this.maxSamples = opts.maxSamplesPerKey ?? 2000;
    this.now = opts.now ?? (() => performance.now());
    this.random = opts.random ?? Math.random;

    this.windowStart = this.now();
    this.resetBuckets();
  }

  private bucket(): StatBucket {
    return new StatBucket(this.maxSamples, this.random);
  }

  private resetBuckets() {
    this.tickWork = this.bucket();
    this.tickInterval = this.bucket();
    this.sections = {};
    this.messages = {};
    this.ticks = 0;
    this.overruns = 0;
  }

  // how long the current window has been collecting
  public get windowElapsedMs(): number {
    return this.now() - this.windowStart;
  }

  public tickStart(): void {
    const now = this.now();

    if (this.lastTickStart !== undefined) {
      const interval = now - this.lastTickStart;
      this.tickInterval.add(interval);

      if (interval > this.expectedIntervalMs * this.overrunFactor) {
        this.overruns++;
      }
    }

    this.lastTickStart = now;
    this.currentTickStart = now;
  }

  public tickEnd(): void {
    if (this.currentTickStart === undefined) return;

    this.tickWork.add(this.now() - this.currentTickStart);
    this.currentTickStart = undefined;
    this.ticks++;
  }

  // time a synchronous section of the game loop
  public time<T>(section: string, fn: () => T): T {
    const start = this.now();
    try {
      return fn();
    } finally {
      this.recordSection(section, this.now() - start);
    }
  }

  public recordSection(section: string, ms: number): void {
    this.sections[section] ??= this.bucket();
    this.sections[section].add(ms);
  }

  public recordMessage(type: string, ms: number): void {
    this.messages[type] ??= this.bucket();
    this.messages[type].add(ms);
  }

  public snapshot(context: Record<string, number> = {}): TickProfilerSummary {
    const windowMs = this.windowElapsedMs;

    const summarizeAll = (buckets: Record<string, StatBucket>) =>
      Object.fromEntries(
        Object.entries(buckets).map(([key, b]) => [key, b.summarize(windowMs)]),
      );

    return {
      windowStart: this.windowStart,
      windowMs: round(windowMs),
      expectedIntervalMs: this.expectedIntervalMs,
      ticks: this.ticks,
      tickWork: this.tickWork.summarize(windowMs),
      tickInterval: (({ busyPercent: _, ...rest }) => rest)(
        this.tickInterval.summarize(windowMs),
      ),
      overruns: this.overruns,
      sections: summarizeAll(this.sections),
      messages: summarizeAll(this.messages),
      context,
    };
  }

  // start a new collection window. tick interval continuity is preserved.
  public reset(): void {
    this.windowStart = this.now();
    this.resetBuckets();
  }
}

// one-line human readable summary, for logs
export function tickProfilerFormat(summary: TickProfilerSummary): string {
  const w = summary.tickWork;
  const i = summary.tickInterval;

  const topSections = Object.entries(summary.sections)
    .sort(([, a], [, b]) => b.totalMs - a.totalMs)
    .slice(0, 5)
    .map(([k, s]) => `${k}=${s.avgMs}/${s.p95Ms}/${s.maxMs}`)
    .join(' ');

  const msgBusy = Object.values(summary.messages).reduce(
    (acc, s) => acc + s.busyPercent,
    0,
  );

  const ctx = Object.entries(summary.context)
    .map(([k, v]) => `${k}=${v}`)
    .join(' ');

  return (
    `ticks=${summary.ticks} work(avg/p95/max)=${w.avgMs}/${w.p95Ms}/${w.maxMs}ms ` +
    `interval(avg/p95/max)=${i.avgMs}/${i.p95Ms}/${i.maxMs}ms ` +
    `overruns=${summary.overruns} busy=${w.busyPercent}%+msgs ${round(msgBusy)}% ` +
    `| ${topSections}${ctx ? ` | ${ctx}` : ''}`
  );
}

// shared instance for the game loop worker
export const tickProfiler = new TickProfiler();
