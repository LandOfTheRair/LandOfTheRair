import type { NPCBehaviorConstructor } from '@lotr/core';
import { aiBehaviorAdd, npcBehaviorAdd } from '@lotr/core';
import { BehaviorType } from '@lotr/interfaces';
import {
  AlchemistBehavior,
  AXPSwapperBehavior,
  BankerBehavior,
  BinderBehavior,
  BufferBehavior,
  ChristmasSantaBehavior,
  CosmeticBehavior,
  CrierBehavior,
  CulinarianBehavior,
  EncrusterBehavior,
  EventPlannerBehavior,
  ExitWarperBehavior,
  FurUpgraderBehavior,
  GuildClerkBehavior,
  GuildmasterBehavior,
  HallOfHeroesBehavior,
  HalloweenCandyBehavior,
  HPDocBehavior,
  IdentifierBehavior,
  ItemModderBehavior,
  MagicianBehavior,
  MPDocBehavior,
  PeddlerBehavior,
  ResetterBehavior,
  RNGArtificerBehavior,
  SmithBehavior,
  SpoilerLoggerBehavior,
  SteelroseBehavior,
  SuccorerBehavior,
  TannerBehavior,
  ThanksgivingFoodBehavior,
  ThanksgivingGunsBehavior,
  ThanksgivingTurkeyBehavior,
  TrainerBehavior,
  TreasureClaimerBehavior,
  TrinketManagerBehavior,
  UpgraderBehavior,
  VendorBehavior,
} from './behaviors';

import { CrazedSaraxaAIBehavior } from './crazedsaraxa';
import { CrazedSedgwickAIBehavior } from './crazedsedgwick';
import { CrazedTonwinAIBehavior } from './crazedtonwin';
import { DedlaenEscortAI } from './dedlaenescort';
import { DefaultAIBehavior } from './default';
import { InsaneRanataAIBehavior } from './insaneranata';
import { ResourceAI } from './resource';
import { SteffenLostChildAI } from './steffenlostchild';
import { TrainingDummyAI } from './trainingdummy';

export const AllAIBehaviors = {
  default: DefaultAIBehavior,
  resource: ResourceAI,
  trainingdummy: TrainingDummyAI,
  dedlaenescort: DedlaenEscortAI,
  steffenlostchild: SteffenLostChildAI,
  crazedsaraxa: CrazedSaraxaAIBehavior,
  crazedsedgwick: CrazedSedgwickAIBehavior,
  crazedtonwin: CrazedTonwinAIBehavior,
  insaneranata: InsaneRanataAIBehavior,
};

const AllNPCBehaviors: Record<BehaviorType, NPCBehaviorConstructor> = {
  [BehaviorType.Crier]: CrierBehavior,
  [BehaviorType.Trainer]: TrainerBehavior,
  [BehaviorType.Vendor]: VendorBehavior,
  [BehaviorType.Peddler]: PeddlerBehavior,
  [BehaviorType.Identifier]: IdentifierBehavior,
  [BehaviorType.Tanner]: TannerBehavior,
  [BehaviorType.Culinarian]: CulinarianBehavior,
  [BehaviorType.Alchemist]: AlchemistBehavior,
  [BehaviorType.Banker]: BankerBehavior,
  [BehaviorType.Encruster]: EncrusterBehavior,
  [BehaviorType.Smith]: SmithBehavior,
  [BehaviorType.Magician]: MagicianBehavior,
  [BehaviorType.Steelrose]: SteelroseBehavior,
  [BehaviorType.Succorer]: SuccorerBehavior,
  [BehaviorType.Upgrader]: UpgraderBehavior,
  [BehaviorType.HallOfHeroes]: HallOfHeroesBehavior,
  [BehaviorType.HPDoc]: HPDocBehavior,
  [BehaviorType.MPDoc]: MPDocBehavior,
  [BehaviorType.Binder]: BinderBehavior,
  [BehaviorType.ItemModder]: ItemModderBehavior,
  [BehaviorType.Cosmetic]: CosmeticBehavior,
  [BehaviorType.Buffer]: BufferBehavior,
  [BehaviorType.Resetter]: ResetterBehavior,
  [BehaviorType.AXPSwapper]: AXPSwapperBehavior,
  [BehaviorType.FurUpgrader]: FurUpgraderBehavior,
  [BehaviorType.GuildClerk]: GuildClerkBehavior,
  [BehaviorType.Guildmaster]: GuildmasterBehavior,
  [BehaviorType.ExitWarper]: ExitWarperBehavior,
  [BehaviorType.SpoilerLogger]: SpoilerLoggerBehavior,
  [BehaviorType.RNGArtificer]: RNGArtificerBehavior,
  [BehaviorType.TreasureClaimer]: TreasureClaimerBehavior,
  [BehaviorType.EventPlanner]: EventPlannerBehavior,
  [BehaviorType.TrinketManager]: TrinketManagerBehavior,
  [BehaviorType.HalloweenCandy]: HalloweenCandyBehavior,
  [BehaviorType.ThanksgivingFood]: ThanksgivingFoodBehavior,
  [BehaviorType.ThanksgivingGuns]: ThanksgivingGunsBehavior,
  [BehaviorType.ThanksgivingTurkey]: ThanksgivingTurkeyBehavior,
  [BehaviorType.ChristmasSanta]: ChristmasSantaBehavior,
};

export function aiRegisterAll(): void {
  Object.entries(AllAIBehaviors).forEach(([name, ai]) =>
    aiBehaviorAdd(name, ai),
  );
  Object.entries(AllNPCBehaviors).forEach(([type, behavior]) =>
    npcBehaviorAdd(type as BehaviorType, behavior),
  );
}

export * from './behaviors';
