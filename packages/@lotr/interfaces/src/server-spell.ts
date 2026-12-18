import type { ICharacter } from './character';
import type { IItemEffect } from './effect';
import type { IMacroCommandArgs } from './macro';
import type { ISpellData } from './spell';
import type { IStatusEffectData } from './status-effect';
import type { DeepPartial } from './typescript';

export interface BaseSpell {
  // aoe casts also cast once with no target at the aoe center
  castsAtGround?: boolean;
  getDuration(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellData: ISpellData,
  ): number;
  getOverrideEffectInfo(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellData: ISpellData,
    override: Partial<IItemEffect>,
  ): DeepPartial<IStatusEffectData>;
  getPotency(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellData: ISpellData,
  ): number;
  cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void;
  showAoEVFX(
    caster: ICharacter | undefined,
    x: number,
    y: number,
    map: string,
  ): void;
}

export interface SpellCastArgs {
  potency: number;
  duration: number;
  range: number;
  spellData: ISpellData;
  callbacks?: { emit: any };
  originalArgs?: Partial<IMacroCommandArgs>;
  x?: number;
  y?: number;
  map?: string;
}
