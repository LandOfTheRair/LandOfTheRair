import type { ICharacter } from '@lotr/interfaces';
import { ItemClass, ItemSlot, Skill, SoundEffect } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { interactionChestOpen, interactionDoorTryOpen } from './interaction';

const d = vi.hoisted(() => ({
  log: [] as unknown[],
  noState: false,
  open: false,
  npcAlive: false,
  inDoor: [] as unknown[],
  broken: false,
  held: {} as Record<string, boolean>,
  canLockpick: true,
  fuzz: undefined as number | undefined,
  random: 0,
  skill: 10,
  specialty: 0,
}));

vi.mock('lodash', async (orig) => {
  const lodash = (await orig<{ default: object }>()).default;
  return {
    ...lodash,
    random: (lo: number, hi: number) => {
      d.log.push(`random:${lo},${hi}`);
      return d.random;
    },
  };
});
vi.mock('@lotr/characters', () => ({
  getSkillLevel: (_: unknown, s: Skill) => (s === Skill.Thievery ? d.skill : 0),
  hasHeldItem: (_: unknown, item: string, hand = 'right') =>
    !!d.held[`${item}:${hand}`],
}));
vi.mock('@lotr/content', () => ({
  itemIsBroken: () => d.broken,
  itemPropertyGet: (item: { itemClass: string }) => item.itemClass,
  settingClassConfigGet: (cls: string, key: string) =>
    key === 'canLockpick' && cls === 'Thief' ? d.canLockpick : undefined,
  settingGameGet: (cat: string, key: string) =>
    `${cat}.${key}` === 'character.thiefLockpickFuzz' ? d.fuzz : undefined,
  traitLevelValue: (_: unknown, t: string) =>
    t === 'LockpickSpecialty' ? d.specialty : 0,
}));
vi.mock('@lotr/equipment', () => ({
  equipmentSlotSet: (_: unknown, slot: ItemSlot, item: unknown) =>
    d.log.push({ slot, item }),
}));
vi.mock('@lotr/ground', () => ({
  groundChestLoot: (map: string, name: string) =>
    d.log.push(`chestLoot:${map}:${name}`),
}));
vi.mock('@lotr/messages', () => ({
  messageSendSimple: (_: unknown, msg: string, sfx?: SoundEffect) =>
    d.log.push(sfx ? `${msg}|${sfx}` : msg),
}));
vi.mock('@lotr/shared', () => ({
  distanceFrom: (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)),
  positionWorldXYToTile: (door: { worldX: number; worldY: number }) => ({
    x: door.worldX,
    y: door.worldY,
  }),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({
    state: d.noState
      ? undefined
      : {
          isDoorOpen: (id: number) => {
            d.log.push(`isOpen:${id}`);
            return d.open;
          },
          isAnyNPCWithId: (id: string) => {
            d.log.push(`npc:${id}`);
            return d.npcAlive;
          },
          getAllInRangeRaw: (pos: unknown, r: number) => {
            d.log.push({ range: pos, r });
            return d.inDoor;
          },
          openDoor: (id: number) => d.log.push(`openDoor:${id}`),
          closeDoor: (id: number) => d.log.push(`closeDoor:${id}`),
          addItemsToGround: (x: number, y: number, items: unknown[]) =>
            d.log.push({ ground: `${map}:${x},${y}`, items }),
        },
  }),
}));
vi.mock('./itemcondition', () => ({
  itemConditionLose: (_: unknown, n: number) => d.log.push(`condition:-${n}`),
}));
vi.mock('./playerskill', () => ({
  playerSkillTryGain: (_: unknown, s: Skill, n: number) =>
    d.log.push(`skill:${s}:${n}`),
}));

const keyItem = { itemClass: ItemClass.Key };

const char = (rightHand?: unknown, baseClass = 'Thief') =>
  ({
    map: 'Town',
    x: 5,
    y: 5,
    baseClass,
    items: { equipment: { [ItemSlot.RightHand]: rightHand } },
  }) as unknown as ICharacter;

const makeDoor = (properties?: Record<string, unknown>) => ({
  id: 7,
  x: 320,
  y: 448,
  worldX: 5,
  worldY: 6,
  properties,
});

const opened = [
  'isOpen:7',
  `You open the door.|${SoundEffect.EnvDoorOpen}`,
  'openDoor:7',
];
const locked = ['isOpen:7', 'The door is locked.'];

beforeEach(() => {
  Object.assign(d, {
    log: [],
    noState: false,
    open: false,
    npcAlive: false,
    inDoor: [],
    broken: false,
    held: {},
    canLockpick: true,
    fuzz: undefined,
    random: 0,
    skill: 10,
    specialty: 0,
  });
});

describe('interactionDoorTryOpen', () => {
  it('opens a plain door, with or without properties', () => {
    expect(interactionDoorTryOpen(char(), makeDoor())).toBe(true);
    expect(d.log).toEqual(opened);
    d.log = [];
    expect(interactionDoorTryOpen(char(), makeDoor({}))).toBe(true);
    expect(d.log).toEqual(opened);
  });

  it('refuses event doors, far doors and missing state', () => {
    expect(
      interactionDoorTryOpen(char(), makeDoor({ requireEventToOpen: true })),
    ).toBe(false);
    expect(d.log).toEqual([]);

    expect(
      interactionDoorTryOpen(char(), { ...makeDoor(), worldX: 7, worldY: 6 }),
    ).toBe(false);
    expect(d.log).toEqual(["You can't reach the door!"]);

    d.log = [];
    expect(
      interactionDoorTryOpen(char(), { ...makeDoor(), worldX: 6, worldY: 4 }),
    ).toBe(true);

    d.log = [];
    d.noState = true;
    expect(interactionDoorTryOpen(char(), makeDoor())).toBe(false);
    expect(d.log).toEqual([]);
  });

  it('closes an open door unless something is in it', () => {
    d.open = true;
    expect(interactionDoorTryOpen(char(), makeDoor({ requireHeld: 'K' }))).toBe(
      true,
    );
    expect(d.log).toEqual([
      'isOpen:7',
      { range: { x: 5, y: 6 }, r: 0 },
      `You close the door.|${SoundEffect.EnvDoorClose}`,
      'closeDoor:7',
    ]);

    d.log = [];
    d.inDoor = [{}];
    expect(interactionDoorTryOpen(char(), makeDoor())).toBe(false);
    expect(d.log.at(-1)).toBe('Something is blocking the door.');
  });

  it('opens a held-item lock with the right key and wears it', () => {
    d.held['K:right'] = true;
    expect(
      interactionDoorTryOpen(char(keyItem), makeDoor({ requireHeld: 'K' })),
    ).toBe(true);
    expect(d.log).toEqual(['isOpen:7', 'condition:-1000', ...opened.slice(1)]);
  });

  it('rejects broken and wrong keys', () => {
    d.broken = true;
    expect(
      interactionDoorTryOpen(char(keyItem), makeDoor({ requireHeld: 'K' })),
    ).toBe(false);
    expect(d.log).toEqual(['isOpen:7', 'Your key is broken!']);

    d.log = [];
    d.broken = false;
    expect(
      interactionDoorTryOpen(char(keyItem), makeDoor({ requireHeld: 'K' })),
    ).toBe(false);
    expect(d.log).toEqual([
      'isOpen:7',
      'condition:-5000',
      'The key does not fit in the lock!',
    ]);

    d.log = [];
    expect(
      interactionDoorTryOpen(
        char(keyItem),
        makeDoor({ requireLockpick: true }),
      ),
    ).toBe(false);
    expect(d.log.at(-1)).toBe('The key does not fit in the lock!');
  });

  it('stays locked for a non-key item or no hand item', () => {
    d.held['K:right'] = true;
    expect(
      interactionDoorTryOpen(
        char({ itemClass: ItemClass.Box }),
        makeDoor({ requireHeld: 'K' }),
      ),
    ).toBe(false);
    expect(d.log).toEqual(locked);

    d.log = [];
    expect(interactionDoorTryOpen(char(), makeDoor({ requireHeld: 'K' }))).toBe(
      false,
    );
    expect(d.log).toEqual(locked);
  });

  it('picks a lock with enough skill, fuzz and specialty', () => {
    d.held['Lockpick:right'] = true;
    d.random = -1;
    d.specialty = 1;
    const props = { requireLockpick: true, skillRequired: 10 };
    expect(interactionDoorTryOpen(char(), makeDoor(props))).toBe(true);
    expect(d.log).toEqual([
      'isOpen:7',
      'random:-2,2',
      `skill:${Skill.Thievery}:10`,
      'You successfully picked the lock!',
      { slot: ItemSlot.RightHand, item: undefined },
      ...opened.slice(1),
    ]);

    d.log = [];
    d.fuzz = 4;
    d.specialty = 0;
    expect(interactionDoorTryOpen(char(), makeDoor(props))).toBe(false);
    expect(d.log).toEqual([
      'isOpen:7',
      'random:-4,4',
      'Your lockpick attempt failed!',
    ]);
  });

  it('needs every lockpick condition', () => {
    d.held['Lockpick:right'] = true;
    const tries = [
      [char(), makeDoor({ requireLockpick: true })],
      [
        char(undefined, 'Mage'),
        makeDoor({ requireLockpick: true, skillRequired: 1 }),
      ],
      [char(), makeDoor({ requireHeld: 'K', skillRequired: 1 })],
    ] as const;
    tries.forEach(([c, dr]) => {
      d.log = [];
      expect(interactionDoorTryOpen(c, dr)).toBe(false);
      expect(d.log).toEqual(locked);
    });

    d.log = [];
    d.held = { 'Lockpick:left': true };
    expect(
      interactionDoorTryOpen(
        char(),
        makeDoor({ requireLockpick: true, skillRequired: 1 }),
      ),
    ).toBe(false);
    expect(d.log).toEqual(locked);

    d.log = [];
    d.held = { 'Lockpick:right': true };
    d.canLockpick = false;
    expect(
      interactionDoorTryOpen(
        char(),
        makeDoor({ requireLockpick: true, skillRequired: 1 }),
      ),
    ).toBe(false);
    expect(d.log).toEqual(locked);
  });

  it('opens a boss door only when the npc is dead', () => {
    d.npcAlive = true;
    expect(
      interactionDoorTryOpen(char(), makeDoor({ lockedIfAlive: 'Boss' })),
    ).toBe(false);
    expect(d.log).toEqual([
      'isOpen:7',
      'npc:Boss',
      'The door is sealed shut by a magical force.',
    ]);

    d.log = [];
    d.npcAlive = false;
    expect(
      interactionDoorTryOpen(char(), makeDoor({ lockedIfAlive: 'Boss' })),
    ).toBe(true);
    expect(d.log).toEqual(['isOpen:7', 'npc:Boss', ...opened.slice(1)]);
  });
});

describe('interactionChestOpen', () => {
  it('drops chest items at the character and empties the chest', () => {
    const items = [{ name: 'Gold' }];
    const chest = { name: 'C1', searchItems: items };
    interactionChestOpen(char(), chest);
    expect(d.log).toEqual(['chestLoot:Town:C1', { ground: 'Town:5,5', items }]);
    expect(chest.searchItems).toEqual([]);
  });

  it('ignores empty chests', () => {
    interactionChestOpen(char(), { name: 'C1' });
    interactionChestOpen(char(), { name: 'C1', searchItems: [] });
    expect(d.log).toEqual([]);
  });
});
