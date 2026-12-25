import { IPlayer, ISpellData } from '@lotr/interfaces';
import { spellNameFromCommand } from '@lotr/shared';
import allSpells from '../../../assets/content/_output/spells.json';
import allTraits from '../../../assets/content/_output/traits.json';

export interface ITileTarget {
  command: string;
  radius: number;
}

const spellsByCommand: Record<string, ISpellData> = {};
Object.entries(allSpells as unknown as Record<string, ISpellData>).forEach(
  ([name, spell]) => (spellsByCommand[name.toLowerCase()] = spell),
);

const traitValues = allTraits as Record<string, { valuePerTier?: number }>;

export function tileTargetFor(
  command: string,
  player: IPlayer,
): ITileTarget | undefined {
  const spellName = spellNameFromCommand(command ?? '');
  if (!spellName || !player?.learnedSpells?.[spellName]) return undefined;

  const meta = spellsByCommand[spellName]?.spellMeta;
  if (!meta?.allowDirectional || !meta.aoe) return undefined;

  const trait = meta.aoeRangeTrait;
  const widen = trait
    ? (traitValues[trait]?.valuePerTier ?? 0) * (player.allTraits?.[trait] ?? 0)
    : 0;

  return { command, radius: (meta.range ?? 0) + widen };
}
