import type { INPC } from '@lotr/interfaces';
import { Allegiance } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { heal } from './health';
import { mana } from './mana';
import { characterTick, npcTick } from './tick';

const tickMocks = vi.hoisted(() => ({ dead: false, hpRegen: 3, mpRegen: 2 }));

vi.mock('./status', () => ({ isDead: () => tickMocks.dead }));
vi.mock('./regen', () => ({
  regenHPGet: () => tickMocks.hpRegen,
  regenMPGet: () => tickMocks.mpRegen,
}));
vi.mock('./health', () => ({ heal: vi.fn() }));
vi.mock('./mana', () => ({ mana: vi.fn() }));

const makeTickChar = (overrides: Partial<INPC> = {}): INPC =>
  ({
    combatTicks: 0,
    hp: { current: 10, maximum: 100 },
    allegiance: Allegiance.Enemy,
    ...overrides,
  }) as INPC;

describe('characterTick', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tickMocks.dead = false;
    tickMocks.hpRegen = 3;
    tickMocks.mpRegen = 2;
  });

  it('does nothing to a dead character', () => {
    const callback = vi.fn();
    const char = makeTickChar({
      combatTicks: 3,
      spellChannel: { ticks: 1, callback },
    });
    tickMocks.dead = true;

    characterTick(char, 5);

    expect(char.combatTicks).toBe(3);
    expect(callback).not.toHaveBeenCalled();
    expect(heal).not.toHaveBeenCalled();
    expect(mana).not.toHaveBeenCalled();
  });

  it('counts combat ticks down to zero and no further', () => {
    const char = makeTickChar({ combatTicks: 1 });

    characterTick(char, 1);
    expect(char.combatTicks).toBe(0);

    characterTick(char, 1);
    expect(char.combatTicks).toBe(0);
  });

  it('runs a channel callback once its ticks run out', () => {
    const callback = vi.fn();
    const char = makeTickChar({ spellChannel: { ticks: 2, callback } });

    characterTick(char, 1);
    expect(char.spellChannel?.ticks).toBe(1);
    expect(callback).not.toHaveBeenCalled();

    characterTick(char, 1);
    expect(callback).toHaveBeenCalledOnce();
    expect(char.spellChannel).toBeUndefined();
  });

  it('regens only on every fifth tick', () => {
    const char = makeTickChar();

    characterTick(char, 4);
    expect(heal).not.toHaveBeenCalled();
    expect(mana).not.toHaveBeenCalled();

    characterTick(char, 10);
    expect(heal).toHaveBeenCalledWith(char, 3);
    expect(mana).toHaveBeenCalledWith(char, 2);
  });

  it('skips healing when the regen would not bring hp above zero', () => {
    const char = makeTickChar({ hp: { current: 2, maximum: 100 } });
    tickMocks.hpRegen = -2;

    characterTick(char, 5);

    expect(heal).not.toHaveBeenCalled();
    expect(mana).toHaveBeenCalledWith(char, 2);
  });

  it('heals when the regen leaves hp above zero', () => {
    const char = makeTickChar({ hp: { current: 3, maximum: 100 } });
    tickMocks.hpRegen = -2;

    characterTick(char, 5);

    expect(heal).toHaveBeenCalledWith(char, -2);
  });
});

describe('npcTick', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tickMocks.dead = false;
  });

  it('ticks a regular npc', () => {
    const npc = makeTickChar({ combatTicks: 2 });

    npcTick(npc, 1);

    expect(npc.combatTicks).toBe(1);
  });

  it('skips natural resources', () => {
    const npc = makeTickChar({
      combatTicks: 2,
      allegiance: Allegiance.NaturalResource,
    });

    npcTick(npc, 5);

    expect(npc.combatTicks).toBe(2);
    expect(heal).not.toHaveBeenCalled();
  });
});
