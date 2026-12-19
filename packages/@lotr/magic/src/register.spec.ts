import { setContentKey } from '@lotr/content';
import type * as Core from '@lotr/core';
import { spellRefGet, spellSettingsLoad } from '@lotr/core';
import { effectRefGet } from '@lotr/effects-engine';
import type { IServerGame, ISpellData } from '@lotr/interfaces';
import { readdirSync } from 'fs';
import { basename } from 'path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Effect } from './effect';
import * as allEffects from './effects';
import { effectsRegisterAll, spellsRegisterAll } from './register';
import { Spell } from './spell';
import * as allSpells from './spells';

vi.mock('@lotr/core', async (original) => ({
  ...(await original<typeof Core>()),
  spellSettingsLoad: vi.fn(),
}));

const game = {} as IServerGame;

const classFilesWithoutExport = (folder: string, exported: object) =>
  readdirSync(`${__dirname}/${folder}`, { recursive: true })
    .map((file) => basename(String(file)))
    .filter((file) => file.endsWith('.ts') && file !== 'index.ts')
    .map((file) => file.replace('.ts', ''))
    .filter((name) => !(name in exported));

const spellsSet = (...names: string[]) =>
  setContentKey(
    'spells',
    Object.fromEntries(
      names.map((name) => [name, { spellName: name } as ISpellData]),
    ),
  );

beforeAll(() => {
  spellsSet('Push', 'Plain');
  effectsRegisterAll(game);
  spellsRegisterAll(game);
});

describe('effectsRegisterAll', () => {
  it('has an export for every effect file', () => {
    // Song is a base class, and Bleeding has never been exported
    expect(classFilesWithoutExport('effects', allEffects).sort()).toEqual([
      'Bleeding',
      'Song',
    ]);
  });

  it('registers every effect under its own name', () => {
    Object.entries(allEffects).forEach(([name, effect]) => {
      expect(effectRefGet(name)).toBeInstanceOf(effect);
      expect(effectRefGet(name)).toBeInstanceOf(Effect);
    });
  });

  it('does not register the base class', () => {
    expect(effectRefGet('Effect')).toBeUndefined();
  });
});

describe('spellsRegisterAll', () => {
  it('has an export for every spell file', () => {
    expect(classFilesWithoutExport('spells', allSpells)).toEqual([]);
  });

  it('loads the spell settings', () => {
    expect(spellSettingsLoad).toHaveBeenCalled();
  });

  it('registers every spell under its own name', () => {
    Object.entries(allSpells).forEach(([name, spell]) => {
      expect(spellRefGet(name)).toBeInstanceOf(spell);
      expect(spellRefGet(name)).toBeInstanceOf(Spell);
    });
  });

  it('does not register the base class', () => {
    expect(spellRefGet('Spell')).toBeUndefined();
  });

  it('gives the base spell only to content without a class', () => {
    expect(spellRefGet('Plain').constructor).toBe(Spell);
    expect(spellRefGet('Push').constructor).toBe(allSpells.Push);
  });

  it('picks up spells added by a content reload', () => {
    expect(spellRefGet('Added')).toBeUndefined();
    spellsSet('Push', 'Plain', 'Added');
    spellsRegisterAll(game);
    expect(spellRefGet('Added').constructor).toBe(Spell);
  });
});
