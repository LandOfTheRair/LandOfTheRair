import { spellGetAll } from '@lotr/content';
import { spellRefAdd, spellSettingsLoad } from '@lotr/core';
import { effectRefRegister } from '@lotr/effects-engine';
import type { IServerGame } from '@lotr/interfaces';
import * as allEffects from './effects';
import { Spell } from './spell';
import * as allSpells from './spells';

export function effectsRegisterAll(game: IServerGame): void {
  Object.entries(allEffects).forEach(([name, effect]) =>
    effectRefRegister(name, new effect(game)),
  );
}

export function spellsRegisterAll(game: IServerGame): void {
  Object.entries(allSpells).forEach(([name, spell]) =>
    spellRefAdd(name, new spell(game)),
  );

  Object.keys(spellGetAll())
    .filter((name) => !(name in allSpells))
    .forEach((name) => spellRefAdd(name, new Spell(game)));

  spellSettingsLoad();
}
