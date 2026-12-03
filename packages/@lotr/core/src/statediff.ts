import type { Operation } from 'fast-json-patch';
import { applyPatch, compare, deepClone } from 'fast-json-patch';
import { pickPaths, type CompiledPath } from './pickpaths';

type Entries = Record<string, unknown>;
type EntryKey = 'players' | 'npcs';

// json of each entry's object fields as of the last diff, by uuid then field
type Seen = Record<string, Record<string, string>>;

const ENTRY_KEYS: EntryKey[] = ['players', 'npcs'];

export interface StateWatcher {
  state: object;
  mirror: Record<string, unknown>;
  seen: Record<EntryKey, Seen>;
}

interface Scope {
  picks: WeakMap<object, WeakMap<CompiledPath[], object>>;
  json: WeakMap<object, string>;
}

// only set while nothing in the game can mutate, so picks and json can be shared by every viewer
let scope: Scope | undefined;

export function stateScopeRun(fn: () => void): void {
  if (scope) {
    fn();
    return;
  }

  scope = { picks: new WeakMap(), json: new WeakMap() };
  try {
    fn();
  } finally {
    scope = undefined;
  }
}

export function stateScopePick<T extends object>(
  character: T | undefined,
  paths: CompiledPath[],
): Partial<T> {
  if (!scope || !character) return pickPaths(character, paths);

  let byPaths = scope.picks.get(character);
  if (!byPaths) {
    byPaths = new WeakMap();
    scope.picks.set(character, byPaths);
  }

  let picked = byPaths.get(paths) as Partial<T> | undefined;
  if (!picked) {
    picked = pickPaths(character, paths);
    byPaths.set(paths, picked);
  }

  return picked;
}

function fieldJson(value: object): string {
  if (!scope) return JSON.stringify(value);

  let json = scope.json.get(value);
  if (json === undefined) {
    json = JSON.stringify(value);
    scope.json.set(value, json);
  }

  return json;
}

function isEntries(value: unknown): value is Entries {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

export function stateWatcherCreate(state: object): StateWatcher {
  return { state, mirror: deepClone(state), seen: { players: {}, npcs: {} } };
}

// object fields unchanged since the last diff are swapped for the mirror's own object, which the diff skips by identity
function entryView(
  live: Entries,
  mirror: unknown,
  seen: Record<string, string>,
  nextSeen: Record<string, string>,
): Entries {
  const mirrorEntry = isEntries(mirror) ? mirror : {};
  const view: Entries = { ...live };
  Object.keys(live).forEach((key) => {
    const value = live[key];
    if (typeof value !== 'object' || value === null) return;

    const json = fieldJson(value);
    nextSeen[key] = json;
    if (json === seen[key] && hasOwn(mirrorEntry, key)) {
      view[key] = mirrorEntry[key];
    }
  });

  return view;
}

function entriesView(
  live: Entries,
  mirror: unknown,
  seen: Seen,
  nextSeen: Seen,
): Entries {
  const mirrorEntries = isEntries(mirror) ? mirror : {};
  const view: Entries = {};
  Object.keys(live).forEach((uuid) => {
    const entry = live[uuid];
    if (!isEntries(entry)) {
      view[uuid] = entry;
      return;
    }

    const entrySeen: Record<string, string> = {};
    nextSeen[uuid] = entrySeen;
    view[uuid] = entryView(
      entry,
      hasOwn(mirrorEntries, uuid) ? mirrorEntries[uuid] : undefined,
      seen[uuid] ?? {},
      entrySeen,
    );
  });

  return view;
}

// same ops as fast-json-patch observe/generate, without walking fields that haven't changed
export function stateWatcherDiff(watcher: StateWatcher): Operation[] {
  const view: Record<string, unknown> = { ...watcher.state };
  const nextSeen: StateWatcher['seen'] = { players: {}, npcs: {} };
  ENTRY_KEYS.forEach((key) => {
    const live = view[key];
    if (!isEntries(live)) return;

    view[key] = entriesView(
      live,
      watcher.mirror[key],
      watcher.seen[key],
      nextSeen[key],
    );
  });

  const ops = compare(watcher.mirror, view);
  if (ops.length > 0) applyPatch(watcher.mirror, ops);

  watcher.seen = nextSeen;
  return ops;
}
