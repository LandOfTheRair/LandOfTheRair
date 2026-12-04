import type { IGroundItem, ISimpleItem } from '@lotr/interfaces';
import type { Operation } from 'fast-json-patch';
import { deepClone } from 'fast-json-patch';

export function patchShouldSend(patch: Operation): boolean {
  if (patch.path.includes('/effects/_hash')) return true;

  // remove these patches since they're mostly superfluous
  if (
    patch.path === '/combatTicks' &&
    patch.op === 'replace' &&
    patch.value !== 0 &&
    patch.value !== 5
  ) {
    return false;
  }

  if (patch.op === 'replace' && patch.path.includes('/statistics')) {
    return false;
  }

  if (
    patch.op === 'replace' &&
    patch.path.includes('/npcs') &&
    patch.path.includes('/mp')
  ) {
    return false;
  }

  if (
    patch.op === 'replace' &&
    patch.path.includes('/allegianceReputation') &&
    ![-102, -101, -100, -99, -98, 98, 99, 100, 101, 102].includes(patch.value)
  ) {
    return false;
  }

  if (
    patch.op === 'replace' &&
    patch.path.includes('/condition') &&
    ![0, 1, 4999, 5000, 5001, 9999, 10000, 10001].includes(patch.value)
  ) {
    return false;
  }

  if (
    patch.op === 'replace' &&
    patch.path.includes('/paidSkills') &&
    patch.value % 10 !== 0
  ) {
    return false;
  }

  if (
    patch.op === 'replace' &&
    patch.path.includes('/skills') &&
    patch.value % 10 !== 0
  ) {
    return false;
  }

  if (patch.op === 'replace' && patch.path.includes('/effects/debuff')) {
    return false;
  }
  if (patch.op === 'replace' && patch.path.includes('/effects/buff')) {
    return false;
  }
  if (patch.op === 'replace' && patch.path.includes('/effects/outgoing')) {
    return false;
  }
  if (patch.op === 'replace' && patch.path.includes('/effects/incoming')) {
    return false;
  }

  if (patch.op === 'replace' && patch.path.includes('/agro')) return false;

  // ideally, it would not generate these patches, but we take what we can
  if (['/x', '/y', '/dir', '/corpseRef'].includes(patch.path)) return false;
  if (patch.path.includes('createdAt')) return false;
  if (patch.path.includes('currentTick')) return false;
  if (patch.path.includes('fov')) return false;
  if (patch.path.includes('_')) return false;

  return true;
}

export function playerPatchShouldSend(patch: Operation): boolean {
  if (patch.path.includes('/npcs') && patch.path.includes('condition')) {
    return false;
  }

  if (
    patch.op === 'replace' &&
    patch.path.includes('/ground') &&
    ['/searchItems'].some((p) => patch.path.includes(p))
  ) {
    return false;
  }

  if (
    (patch.op === 'replace' || patch.op === 'add' || patch.op === 'remove') &&
    patch.path.includes('/ground') &&
    ['/tansFor', '/corpseLevel', '/playersHeardDeath', '/expiresAt'].some((p) =>
      patch.path.includes(p),
    )
  ) {
    return false;
  }

  // the client holds a number in place of each search item, so ops inside one have nothing to apply to
  if (/\/ground\/.*\/searchItems\/\d+\//.test(patch.path)) return false;

  if (
    (patch.op === 'replace' || patch.op === 'add') &&
    patch.path.includes('/currentTick')
  ) {
    return false;
  }

  if (patch.op === 'replace' && patch.path.includes('/agro')) return false;

  return true;
}

function corpseStrip(corpse: IGroundItem): void {
  delete corpse.item.mods.tansFor;
  delete corpse.item.mods.corpseLevel;
  delete corpse.item.mods.playersHeardDeath;

  if ((corpse.item.mods.searchItems?.length ?? 0) > 0) {
    corpse.item.mods.searchItems = [1 as unknown as ISimpleItem];
  }
}

// parts is the path below /ground: [], [x], [x, y], [x, y, itemClass] or [x, y, itemClass, index]
function groundAddCorpses(parts: string[], value: unknown): IGroundItem[] {
  if (parts.length > 2) {
    if (parts[2] !== 'Corpse') return [];
    if (parts.length === 3) return value as IGroundItem[];
    return parts.length === 4 ? [value as IGroundItem] : [];
  }

  let levels = [value];
  for (let depth = parts.length; depth < 2; depth++) {
    levels = levels.flatMap((level) => Object.values(level as object));
  }

  const tiles = levels as Partial<Record<string, IGroundItem[]>>[];
  return tiles.flatMap((tile) => tile.Corpse ?? []);
}

// corpses are diffed by position, so a corpse shifting down a slot sends its loot from here
function searchItemsStub(parts: string[], value: unknown): unknown {
  if (parts.length > 7) return 1;

  return Array.isArray(value) && value.length > 0 ? [1] : [];
}

// strips a copy, since the patch value is the same object the state mirror now holds
export function playerPatchModify(patch: Operation): Operation {
  if (patch.op !== 'add' || !patch.path.startsWith('/ground')) return patch;

  const parts = patch.path.split('/').slice(2);
  if (parts[2] === 'Corpse' && parts[6] === 'searchItems') {
    return { ...patch, value: searchItemsStub(parts, patch.value) };
  }

  if (groundAddCorpses(parts, patch.value).length === 0) return patch;

  const value = deepClone(patch.value);
  groundAddCorpses(parts, value).forEach(corpseStrip);

  return { ...patch, value };
}
