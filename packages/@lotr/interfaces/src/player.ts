import type { IAccountBank } from './accountbank';
import type { SubscriptionTier } from './accountpremium';
import type { IAccountAchievements } from './achievements';
import type {
  DamageClass,
  Skill,
  SkillBlock,
  TradeskillBlock,
} from './building-blocks';
import type { ICharacter } from './character';
import type { ICharacterItems } from './characteritems';
import type {
  ICharacterLockers,
  ICharacterPouch,
  IMaterialStorage,
} from './characterlockers';
import type { ICharacterQuests } from './characterquests';
import type { ICharacterTraits } from './charactertraits';
import type { IGround } from './ground';
import type { IMacroCommandArgs } from './macro';
import type { INPC } from './npc';
import type { ICharacterStatistics, ISessionStatistics } from './statistics';

export type BGM = 'town' | 'dungeon' | 'wilderness';

export type CommandCallback = () => void & { args: IMacroCommandArgs };

export interface IPlayer extends ICharacter {
  charSlot: number;

  username: string;
  subscriptionTier: SubscriptionTier;

  bank: IAccountBank;
  items: ICharacterItems;
  traits: ICharacterTraits;
  quests: ICharacterQuests;
  statistics: ICharacterStatistics;
  lockers: ICharacterLockers;
  accountLockers: ICharacterLockers & IMaterialStorage & ICharacterPouch;
  achievements: IAccountAchievements;

  z: number;

  exp: number;
  axp: number;

  gainingAXP: boolean;

  highestLevel: number;
  ancientLevel: number;

  swimLevel: number;
  swimElement: DamageClass | string;

  flaggedSkills: Skill[];
  skillTicks: number;
  paidSkills: SkillBlock;

  lastTileDesc: string;
  lastRegionDesc: string;
  bgmSetting: BGM;

  hungerTicks: number;

  partyName: string;
  respawnPoint: { x: number; y: number; map: string };
  lastDeathLocation?: { map: string; x: number; y: number };

  dailyItems: Record<string, number>;

  runes: (string | null)[];
  learnedRunes: string[];

  tradeskills: TradeskillBlock;
  learnedRecipes: string[];

  teleportLocations: Record<string, { x: number; y: number; map: string }>;

  sessionStatistics: ISessionStatistics;

  isGM: boolean;
  isTester: boolean;

  guildId?: string;

  actionQueue?: { fast: CommandCallback[]; slow: CommandCallback[] };
}

export interface IPlayerState {
  npcs: Record<string, Partial<INPC>>;
  players: Record<string, Partial<IPlayer>>;
  ground: IGround;
  openDoors: Record<number, boolean>;
}
