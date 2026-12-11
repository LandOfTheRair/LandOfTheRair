import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorldSettings } from './models/orm/WorldSettings';
import * as worldDb from './world';

const worldStore = vi.hoisted(() => ({ findSingle: vi.fn(), save: vi.fn() }));

vi.mock('./database', () => ({
  dbFindSingle: worldStore.findSingle,
  dbSave: worldStore.save,
}));

// each load replaces the module settings, so tests stay independent
const loadWorld = async (stored: Partial<WorldSettings> | null) => {
  worldStore.findSingle.mockResolvedValue(stored);
  await worldDb.dbWorldSettingsLoad();
  return worldDb;
};

const makeTestSettings = (): Partial<WorldSettings> => ({
  motd: 'hi',
  spellPotencyMultiplierOverrides: {},
  bonusXPSkillGainMaps: {},
});

describe('world db', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads the stored settings by any id', async () => {
    const stored = makeTestSettings();
    const world = await loadWorld(stored);

    expect(worldStore.findSingle).toHaveBeenCalledWith(WorldSettings, {
      _id: { $exists: true },
    });
    expect(world.dbWorldMotdGet()).toBe('hi');
    expect(world.dbWorldRunningGet()).toBe(false);
    expect(worldStore.save).not.toHaveBeenCalled();
  });

  it('creates and saves default settings when none are stored', async () => {
    const world = await loadWorld(null);

    expect(world.dbWorldMotdGet()).toBe('Welcome to Land of the Rair!');
    const [saved] = worldStore.save.mock.calls[0];
    expect(saved).toBeInstanceOf(WorldSettings);
  });

  it('saves running and stopped states', async () => {
    const stored = makeTestSettings();
    const world = await loadWorld(stored);

    await world.dbWorldRunningSave();
    expect(world.dbWorldRunningGet()).toBe(true);
    await world.dbWorldStoppedSave();
    expect(world.dbWorldRunningGet()).toBe(false);
    expect(worldStore.save.mock.calls).toEqual([[stored], [stored]]);
  });

  it('waits for running saves and passes failures up', async () => {
    const world = await loadWorld(makeTestSettings());
    worldStore.save.mockRejectedValueOnce(new Error('down'));
    await expect(world.dbWorldRunningSave()).rejects.toThrow('down');
    worldStore.save.mockRejectedValueOnce(new Error('down'));
    await expect(world.dbWorldStoppedSave()).rejects.toThrow('down');
  });

  it('sets the motd and saves', async () => {
    const world = await loadWorld(makeTestSettings());

    world.dbWorldMotdSet('new motd');
    expect(world.dbWorldMotdGet()).toBe('new motd');
    expect(worldStore.save).toHaveBeenCalledTimes(1);
  });

  it('sets, reads and clears spell multipliers', async () => {
    const world = await loadWorld(makeTestSettings());

    await world.dbWorldSpellMultiplierSet('Fireball', 2);
    expect(world.dbWorldSpellMultiplierGet('Fireball')).toBe(2);
    expect(world.dbWorldSpellMultipliersGet()).toEqual({ Fireball: 2 });

    await world.dbWorldSpellMultiplierSet('Fireball', 0);
    expect(world.dbWorldSpellMultiplierGet('Fireball')).toBe(0);
    expect(world.dbWorldSpellMultipliersGet()).toEqual({});
    expect(worldStore.save).toHaveBeenCalledTimes(2);

    worldStore.save.mockRejectedValueOnce(new Error('down'));
    await expect(world.dbWorldSpellMultiplierSet('Ice', 1)).rejects.toThrow(
      'down',
    );
  });

  it('toggles map bonus xp and saves', async () => {
    const world = await loadWorld(makeTestSettings());

    await world.dbWorldMapBonusXPToggle('Rylt');
    expect(world.dbWorldMapBonusXPGet('Rylt')).toBe(true);
    await world.dbWorldMapBonusXPToggle('Rylt');
    expect(world.dbWorldMapBonusXPGet('Rylt')).toBe(false);
    expect(world.dbWorldMapBonusXPGet('Yzalt')).toBe(false);
    expect(worldStore.save).toHaveBeenCalledTimes(2);

    worldStore.save.mockRejectedValueOnce(new Error('down'));
    await expect(world.dbWorldMapBonusXPToggle('Rylt')).rejects.toThrow('down');
  });
});
