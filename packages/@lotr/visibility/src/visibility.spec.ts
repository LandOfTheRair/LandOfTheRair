import type { ICharacter } from '@lotr/interfaces';
import { Allegiance, FOVVisibility, Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const world = vi.hoisted(() => ({
  map: undefined as any,
  canHideAt: true,
  visible: [] as Array<[number, number]>,
}));

vi.mock('@lotr/world', () => ({
  worldGetMapAndState: () => ({ map: world.map, state: undefined }),
}));

vi.mock('@lotr/content', () => ({
  settingClassConfigGet: (baseClass: string) => baseClass === 'Thief',
  traitLevel: (char: ICharacter, trait: string) => char.allTraits[trait] ?? 0,
}));

vi.mock('@lotr/characters', () => ({
  perceptionGet: (char: ICharacter) => char.totalStats[Stat.Perception] ?? 0,
  getStat: (char: ICharacter, stat: Stat) => char.totalStats[stat] ?? 0,
}));

import { darknessCreatePermanent } from './darkness';
import {
  visibilityCalculateFOV,
  visibilityCanSee,
  visibilityIsTargetInViewRange,
  visibilityIsVisibleTo,
} from './fov';
import {
  visibilityCanHide,
  visibilityCanSeeThroughStealthOf,
  visibilityReasonUnableToHide,
} from './stealth';

let mapId = 0;

const makeChar = (
  overrides: Partial<ICharacter> = {},
  effects: string[] = [],
) =>
  ({
    uuid: 'me',
    username: 'me',
    map: `map${mapId}`,
    x: 10,
    y: 10,
    baseClass: 'Warrior',
    allegiance: Allegiance.None,
    mp: { current: 5, maximum: 5 },
    totalStats: {},
    allTraits: {},
    effects: { _hash: Object.fromEntries(effects.map((e) => [e, {}])) },
    ...overrides,
  }) as unknown as ICharacter;

beforeEach(() => {
  mapId++;
  world.canHideAt = true;
  world.visible = [
    [10, 10],
    [11, 10],
  ];
  world.map = {
    checkIfCanHideAt: () => world.canHideAt,
    fovCalculator: {
      compute: (
        _x: number,
        _y: number,
        _dist: number,
        _isVisible: unknown,
        reveal: (x: number, y: number) => void,
      ) => world.visible.forEach(([x, y]) => reveal(x, y)),
    },
  };
});

describe('visibilityCalculateFOV', () => {
  it('reveals what the fov calculator reveals', () => {
    const char = makeChar();
    visibilityCalculateFOV(char);

    expect(char.fov).toEqual({
      0: { 0: FOVVisibility.CanSee },
      1: { 0: FOVVisibility.CanSee },
    });
    expect(visibilityCanSee(char, 1, 0)).toBe(true);
    expect(visibilityCanSee(char, 2, 0)).toBe(false);
  });

  it('sees nothing when blind', () => {
    const char = makeChar({}, ['Blind']);
    visibilityCalculateFOV(char);

    expect(visibilityCanSee(char, 0, 0)).toBe(false);
    expect(Object.keys(char.fov)).toHaveLength(9);
  });

  it('marks dark tiles as seen-but-dark with darkvision and unseen without', () => {
    darknessCreatePermanent(`map${mapId}`, 11, 10);

    const plain = makeChar();
    visibilityCalculateFOV(plain);
    expect(plain.fov[1]?.[0]).toBe(FOVVisibility.CantSee);

    const darkVision = makeChar({}, ['DarkVision']);
    visibilityCalculateFOV(darkVision);
    expect(darkVision.fov[1]?.[0]).toBe(FOVVisibility.CanSeeButDark);
  });

  it('sees everything with wallsight', () => {
    world.visible = [];
    const char = makeChar({}, ['WallSight']);
    visibilityCalculateFOV(char);

    expect(visibilityCanSee(char, -4, 4)).toBe(true);
  });

  it('leaves fov alone on a missing map', () => {
    world.map = undefined;
    const char = makeChar();
    visibilityCalculateFOV(char);

    expect(char.fov).toBeUndefined();
  });
});

describe('visibilityCanHide', () => {
  it('blocks hiding with a reason for each rule', () => {
    const cases: Array<[ICharacter, string]> = [
      [makeChar({}, ['Revealed']), 'You cannot hide right now!'],
      [makeChar({}, ['Hidden']), 'You are already hidden!'],
      [
        makeChar({ baseClass: 'Thief', mp: { current: 0 } } as any),
        'You do not have the energy to hide!',
      ],
    ];

    cases.forEach(([char, reason]) => {
      expect(visibilityCanHide(char)).toBe(false);
      expect(visibilityReasonUnableToHide(char)).toBe(reason);
    });
  });

  it('needs a hideable spot unless it is dark', () => {
    world.canHideAt = false;
    const char = makeChar();
    expect(visibilityCanHide(char)).toBe(false);
    expect(visibilityReasonUnableToHide(char)).toBe('You cannot hide here!');

    darknessCreatePermanent(char.map, char.x, char.y);
    expect(visibilityCanHide(char)).toBe(true);
    expect(visibilityReasonUnableToHide(char)).toBe('');
  });

  it('blocks singing unless the singer has shadowsong', () => {
    expect(visibilityCanHide(makeChar({}, ['Singing']))).toBe(false);
    expect(
      visibilityCanHide(
        makeChar({ allTraits: { Shadowsong: 1 } } as any, ['Singing']),
      ),
    ).toBe(true);
  });
});

describe('visibilityCanSeeThroughStealthOf', () => {
  it('applies the rules in order', () => {
    const hidden = (stealth: number) =>
      makeChar(
        { uuid: 'them', totalStats: { [Stat.Stealth]: stealth } } as any,
        ['Hidden'],
      );
    const looker = makeChar({ totalStats: { [Stat.Perception]: 10 } } as any);

    expect(visibilityCanSeeThroughStealthOf(undefined as any, hidden(0))).toBe(
      false,
    );
    expect(
      visibilityCanSeeThroughStealthOf(
        makeChar({ allegiance: Allegiance.GM }),
        makeChar({}, ['Shadowmeld']),
      ),
    ).toBe(true);
    expect(
      visibilityCanSeeThroughStealthOf(
        looker,
        makeChar({ onlyVisibleTo: 'other' } as any),
      ),
    ).toBe(false);
    expect(
      visibilityCanSeeThroughStealthOf(
        makeChar({ partyName: 'p' } as any),
        makeChar({ partyName: 'p' } as any, ['Shadowmeld']),
      ),
    ).toBe(true);
    expect(
      visibilityCanSeeThroughStealthOf(looker, makeChar({}, ['Invisibility'])),
    ).toBe(false);
    expect(
      visibilityCanSeeThroughStealthOf(
        makeChar({}, ['TrueSight']),
        makeChar({}, ['Invisibility']),
      ),
    ).toBe(true);
    expect(
      visibilityCanSeeThroughStealthOf(looker, makeChar({}, ['Shadowmeld'])),
    ).toBe(false);
    expect(visibilityCanSeeThroughStealthOf(looker, hidden(9))).toBe(true);
    expect(visibilityCanSeeThroughStealthOf(looker, hidden(10))).toBe(false);
    expect(visibilityCanSeeThroughStealthOf(looker, makeChar())).toBe(true);
  });
});

describe('visibilityIsVisibleTo and visibilityIsTargetInViewRange', () => {
  const at = (x: number, y: number, fov?: ICharacter['fov']) =>
    ({ x, y, fov }) as ICharacter;
  const looker = at(5, 5, { 1: { [-1]: FOVVisibility.CanSee } });

  it('checks the target offset against the looker fov', () => {
    expect(visibilityIsVisibleTo(looker, at(6, 4))).toBe(true);
    expect(visibilityIsVisibleTo(looker, at(4, 6))).toBe(false);
    expect(visibilityIsTargetInViewRange(looker, at(6, 4))).toBe(true);
    expect(visibilityIsTargetInViewRange(looker, at(4, 6))).toBe(false);
  });

  it('skips sight checks when asked', () => {
    expect(visibilityIsVisibleTo(looker, at(4, 6), false)).toBe(true);
    expect(visibilityIsTargetInViewRange(looker, at(4, 6), false)).toBe(true);
    expect(visibilityIsVisibleTo(at(0, 0), at(0, 0), false)).toBe(true);
  });

  it('sees nobody on another map', () => {
    const elsewhere = { ...at(6, 4), map: 'Other' } as ICharacter;
    expect(visibilityIsVisibleTo(looker, elsewhere)).toBe(false);
    expect(visibilityIsVisibleTo(looker, elsewhere, false)).toBe(false);
  });

  it('sees nothing without a fov', () => {
    expect(visibilityIsVisibleTo(at(0, 0), at(0, 0))).toBe(false);
    expect(visibilityIsTargetInViewRange(at(0, 0), at(0, 0))).toBe(false);
  });
});
