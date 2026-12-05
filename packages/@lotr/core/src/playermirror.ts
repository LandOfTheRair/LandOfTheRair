import type { IPlayer } from '@lotr/interfaces';
import type { Operation } from 'fast-json-patch';
import {
  applyPatch,
  compare,
  deepClone,
  escapePathComponent,
} from 'fast-json-patch';
import { patchShouldSend } from './transmission.patch';

type Node = Record<string, unknown>;

interface SharedLeaf {
  path: string[];
  ref: object;
}

export interface PlayerMirror {
  player: IPlayer;
  value: Node;
  shared: SharedLeaf[];
}

const hasToJSON = (value: unknown): value is { toJSON: () => unknown } =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Node)['toJSON'] === 'function';

function nodeAt(root: unknown, path: string[]): unknown {
  let node = root;
  for (const key of path) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Node)[key];
  }

  return node;
}

function setAt(root: Node, path: string[], value: unknown): void {
  const parent = nodeAt(root, path.slice(0, -1));
  if (typeof parent !== 'object' || parent === null) return;

  (parent as Node)[path[path.length - 1]!] = value;
}

const pointer = (path: string[]) =>
  path.map((key) => `/${escapePathComponent(key)}`).join('');

// ObjectIds and Dates never equal their json in the mirror, so ones whose patches are always dropped are held by reference
function findDroppedLeaves(
  node: unknown,
  path: string[],
  out: SharedLeaf[],
): void {
  if (typeof node !== 'object' || node === null) return;

  Object.keys(node).forEach((key) => {
    const value = (node as Node)[key];
    const at = [...path, key];
    if (!hasToJSON(value)) {
      findDroppedLeaves(value, at, out);
      return;
    }

    const patch = { op: 'replace', path: pointer(at), value: value.toJSON() };
    if (!patchShouldSend(patch as Operation)) {
      out.push({ path: at, ref: value });
    }
  });
}

export function playerMirrorCreate(player: IPlayer): PlayerMirror {
  const value = deepClone(player) as Node;
  const shared: SharedLeaf[] = [];
  findDroppedLeaves(player, [], shared);
  shared.forEach((leaf) => setAt(value, leaf.path, leaf.ref));

  return { player, value, shared };
}

// a replaced leaf goes back to the json the mirror would otherwise hold, so its change still patches
function releaseReplacedLeaves(mirror: PlayerMirror): void {
  const isKept = (leaf: SharedLeaf) =>
    nodeAt(mirror.player, leaf.path) === leaf.ref;
  if (mirror.shared.every(isKept)) return;

  mirror.shared
    .filter((leaf) => !isKept(leaf))
    .forEach((leaf) => setAt(mirror.value, leaf.path, deepClone(leaf.ref)));
  mirror.shared = mirror.shared.filter(isKept);
}

// the send filter drops every op at these keys, so the mirror holds the player's own value and the diff finds no change
const NEVER_SENT_KEYS = ['fov', 'x', 'y', 'dir'];

function shareNeverSentKeys(mirror: PlayerMirror): void {
  const player = mirror.player as unknown as Node;
  NEVER_SENT_KEYS.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(player, key)) {
      mirror.value[key] = player[key];
    }
  });
}

export function playerMirrorDiff(mirror: PlayerMirror): Operation[] {
  releaseReplacedLeaves(mirror);
  shareNeverSentKeys(mirror);

  const patches = compare(mirror.value, mirror.player);
  if (patches.length > 0) applyPatch(mirror.value, patches);

  return patches;
}
