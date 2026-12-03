const MISSING = Symbol('missing');

export interface CompiledPath {
  path: string[];
  parents: string[];
  leaf: string;
}

// lodash pick re-parses every dotted path per call, which adds up when building views of every nearby character
export function pickPathsCompile(keys: string[]): CompiledPath[] {
  return keys.map((key) => {
    const path = key.split('.');
    return { path, parents: path.slice(0, -1), leaf: path.at(-1) ?? key };
  });
}

function readPath(obj: unknown, path: string[]): unknown {
  let value = obj;
  for (const part of path) {
    if (!(part in Object(value))) return MISSING;
    value = (value as Record<string, unknown>)[part];
  }

  return value;
}

function writePath(
  out: Record<string, unknown>,
  { parents, leaf }: CompiledPath,
  value: unknown,
): void {
  let target = out;
  for (const part of parents) {
    const next = target[part];
    const isObject =
      next !== null && (typeof next === 'object' || typeof next === 'function');
    if (!isObject) target[part] = {};
    target = target[part] as Record<string, unknown>;
  }

  target[leaf] = value;
}

// matches lodash pick for compiled dotted paths: only present keys, same key order, leaf values shared
export function pickPaths<T extends object>(
  obj: T | undefined,
  paths: CompiledPath[],
): Partial<T> {
  const out: Record<string, unknown> = {};
  paths.forEach((compiled) => {
    const value = readPath(obj, compiled.path);
    if (value !== MISSING) writePath(out, compiled, value);
  });

  return out as Partial<T>;
}
