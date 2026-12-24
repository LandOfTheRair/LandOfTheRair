import { extend, isArray, isEmpty, random, sample } from 'lodash';
import uuid from 'uuid/v4';

import type {
  IMapState,
  IServerGame,
  ISpawner,
  IWorldMap,
} from '@lotr/interfaces';

import type {
  Holiday,
  IAI,
  INPC,
  INPCDefinition,
  Rollable,
} from '@lotr/interfaces';
import { FestivalStat, Hostility } from '@lotr/interfaces';

import { characterStatTotalsCalculate, isDead } from '@lotr/characters';
import { isHoliday, npcGet } from '@lotr/content';
import { characterLocation, consoleError } from '@lotr/logger';
import { rollInOneHundred, rngLootChooseWithReplacement } from '@lotr/rng';
import { visibilityCalculateFOV } from '@lotr/visibility';
import { aiBehaviorGet } from './airegistry';
import { agroForgetCharacter } from './agro';
import { npcAddAttribute, npcMakeElite } from './npcbuffs';
import { npcCreateFromDefinition } from './npccreate';
import { effectsTick, effectAdd } from '@lotr/effects-engine';
import { equipmentEffectsTryCast } from '@lotr/equipment';
import { worldEventStatGet, worldEventIsActive } from '@lotr/world';

// the knowledge radius is 8, the rest is lead so a walking player finds the area refilled
const DORMANT_WAKE_RANGE = 18;
const MAX_OWED_SPAWNS_PER_MAP_TICK = 3;

// seconds an npc nobody can see keeps its agro, and so keeps its effects ticking
const UNSEEN_AGRO_SECONDS = 60;

// elites are guaranteed at the cap, and otherwise happen 1% of the time
export function spawnerIsEliteDue(
  eliteTick: number,
  eliteTickCap: number,
  roll: number,
): boolean {
  return eliteTick >= eliteTickCap || roll === 1;
}

export class Spawner implements ISpawner {
  public readonly id = uuid();

  private x!: number;
  private y!: number;
  private map!: string;
  private name!: string;

  private currentTick = 0;
  private currentEliteTick = 0;

  // spawner settings
  private respawnRate = 120; // the number of seconds before a new creatures comes from the spawner

  private initialSpawn = 0; // the number of creatures the spawner will spawn initially
  private maxCreatures = 5; // the maximum number of creatures the spawner can have
  private spawnRadius = 0; // the number of tiles around the spawner that a creature can spawn
  private randomWalkRadius = 10; // the number of tiles away a creature will walk on it's own
  private leashRadius = 20; // the number of tiles away a creature can chase before it's pulled back to the spawner

  private paths: string[] = []; // the paths creatures can walk specified by this spawner
  private npcDefs: INPCDefinition[] = []; // the npc definitions
  private npcIds: string[] | any[] = []; // the npc ids or { npcId, chance } for potential spawned creatures
  private npcAISettings: string[] = []; // the ai the npcs should consider when spawning (if none, default is used)

  private alwaysSpawn?: boolean; // whether the spawner should always spawn or not (used for specific spawners that cannot be blocked by caps)
  private shouldSerialize?: boolean; // whether the spawner should save its state or not (boss only)
  private requireDeadToRespawn = false; // whether the spawner can keep spawning while it has living creatures
  private isDangerous = false; // whether the creature is "dangerous" or not (strips)
  private respectKnowledge = true; // whether the npcs should be acting if true, they only act where players have knowledge (green, town, and lair spawners always act)
  private requireHoliday?: Holiday; // if this spawner requires a holiday to be active, it's set to this
  private attributeAddChance = 0; // whether the spawner can add random attributes to the npcs it spawns (and the chance for it to do so)

  private shouldStrip = false; // whether the creature should strip all your gear on death
  private stripRadius = 0; // the radius around the strip point (0 = no spread) gear spreads to
  private stripX?: number; // the specific x to strip to (default: spawner x)
  private stripY?: number; // the specific y to strip to (default: spawner y)
  private shouldEatTier = 0; // if the creature eats, and if so, how badly it does

  private eliteTickCap = 50; // the number of creatures required to spawn an elite (-1 = no elites)
  private removeDeadNPCs = true; // remove npcs when dead? if no, this is a spawner like a green spawner, where those npcs need to respawn
  private removeWhenNoNPCs = false; // remove this spawner when no npcs? generally used for on-the-fly spawners
  private npcCreateCallback?: (npc: INPC, spawner: Spawner) => void; // the callback for creating an npc - used for summons, generally
  private doInitialSpawnImmediately?: boolean; // whether or not the spawner should spawn creatures immediately or wait

  private requireEvent?: string; // the event required for this spawner to be active

  // spawner live properties
  private npcs: INPC[] = []; // the npcs currently in existence on this spawner
  private hasDoneInitialSpawn?: boolean; // whether or not the initial spawn has been done for this spawner
  private npcAI: Record<string, IAI> = {}; // the ai for each npc on this spawner
  private replaceNPCTicks: Record<string, number> = {}; // the number of ticks before we replace a dead (probably green) NPC
  private replaceNPCDefs: Record<string, INPCDefinition> = {};
  private unseenAgroSeconds = new Map<string, number>();
  private sleepingNPCs = new Set<string>(); // npcs whose effects were skipped because nobody is near
  private deferredSpawns = 0; // spawns that came due while nobody was near
  private hasFilled = false; // whether the spawner has reached maxCreatures since startup

  private get tickRate() {
    return 1 + (worldEventStatGet(FestivalStat.SpawnTickMultiplierBoost) ?? 0);
  }

  public get areAnyNPCsAlive(): boolean {
    return this.npcs.some((npc) => !isDead(npc));
  }

  public get canBeSaved(): boolean {
    return !!this.shouldSerialize;
  }

  public get walkingAttributes() {
    return {
      randomWalkRadius: this.randomWalkRadius,
      leashRadius: this.leashRadius,
    };
  }

  public get hasPaths(): boolean {
    return this.paths?.length > 0;
  }

  public get pos() {
    return { x: this.x, y: this.y };
  }

  public get spawnerName() {
    return this.name;
  }

  public get currentTickForSave() {
    return this.currentTick;
  }

  public get areCreaturesDangerous(): boolean {
    return this.isDangerous;
  }

  public get allNPCS(): INPC[] {
    return this.npcs;
  }

  public get respawnTimeSeconds(): number {
    return this.respawnRate;
  }

  private get canRespawn(): boolean {
    return (
      !this.mapRef.disableCreatureRespawn &&
      (this.currentTick === 0 ||
        (this.currentTick > this.respawnRate && this.respawnRate > 0))
    );
  }

  private get isUnderNPCCap(): boolean {
    return this.npcs.length < this.maxCreatures;
  }

  private get isAbleToSpawn(): boolean {
    return this.alwaysSpawn || this.mapRef.canSpawnCreatures;
  }

  private get canISpawnAnNPCRightNow(): boolean {
    return this.canRespawn && this.isUnderNPCCap && this.isAbleToSpawn;
  }

  private get isSpawnDue(): boolean {
    return (
      this.canRespawn &&
      this.isAbleToSpawn &&
      this.npcs.length + this.deferredSpawns < this.maxCreatures
    );
  }

  // watched spawners always spawn on time, and every spawner fills once first so areas hold today's population
  private get isDormantSpawner(): boolean {
    return (
      this.hasFilled &&
      this.respectKnowledge &&
      !this.alwaysSpawn &&
      !this.shouldSerialize &&
      !this.requireEvent &&
      !this.requireHoliday &&
      !this.requireDeadToRespawn &&
      !this.hasPaths &&
      !this.removeWhenNoNPCs &&
      !this.npcCreateCallback
    );
  }

  private get isPlayerNear(): boolean {
    return (
      this.mapState.getAllPlayersInRange(
        this.pos,
        this.spawnRadius + DORMANT_WAKE_RANGE,
      ).length > 0
    );
  }

  public get respectsKnowledge(): boolean {
    return this.respectKnowledge;
  }

  public get allPossibleNPCSpawns(): INPCDefinition[] {
    return this.npcDefs;
  }

  public get allPossibleNPCSpawnsById(): Rollable[] | string[] {
    return this.npcIds;
  }

  private get canBeActive(): boolean {
    if (this.requireHoliday && !isHoliday(this.requireHoliday)) {
      return false;
    }
    if (this.requireEvent && !worldEventIsActive(this.requireEvent)) {
      return false;
    }
    return true;
  }

  public get mapName() {
    return this.mapRef.name;
  }

  constructor(
    private game: IServerGame,
    private mapRef: IWorldMap,
    private mapState: IMapState,
    spawnOpts: Partial<Spawner> = {},
  ) {
    extend(this, spawnOpts);

    if (this.mapRef.disableCreatureRespawn) this.currentTick = 0;
  }

  public tryInitialSpawn() {
    if (this.doInitialSpawnImmediately && this.currentTick === 0) {
      this.doInitialSpawn();
    }
  }

  private get canDesyncRespawnTimer(): boolean {
    return (
      this.respawnRate > 0 &&
      !this.requireDeadToRespawn &&
      !this.requireEvent &&
      this.initialSpawn < this.maxCreatures
    );
  }

  // spawners that start together would all respawn in the same second
  public desyncRespawnTimer(): void {
    if (!this.canDesyncRespawnTimer) return;
    this.currentTick = random(0, this.respawnRate);
  }

  public setTick(tick: number): void {
    this.currentTick = tick;
    this.currentEliteTick = tick;
  }

  // triggers every second
  public steadyTick(): void {
    if (!this.canBeActive) return;

    if (this.requireDeadToRespawn) {
      if (this.npcs.length === 0) this.increaseTick();
    } else {
      this.increaseTick();
    }

    if (this.isDormantSpawner) {
      this.dormantRespawnTick();
    } else if (this.canISpawnAnNPCRightNow) {
      this.currentTick = 0;
      this.createNPC();
    }

    if (!this.isUnderNPCCap) this.hasFilled = true;

    this.buffTick();
  }

  // a spawn nobody is near to see is owed instead, and paid out once a player comes close
  private dormantRespawnTick(): void {
    const isDue = this.isSpawnDue;
    if (!isDue && this.deferredSpawns === 0) return;
    if (isDue) this.currentTick = 0;
    if (!isDue && this.isOwedBudgetSpent) return;

    const isNear = this.isPlayerNear;
    if (isDue && isNear && this.deferredSpawns === 0) {
      this.createNPC();
      return;
    }

    if (isDue) this.deferredSpawns++;
    if (isNear) this.payOwedSpawn();
  }

  // the map budget spreads a big refill over several ticks
  private get isOwedBudgetSpent(): boolean {
    return this.mapState.owedSpawnsThisTick >= MAX_OWED_SPAWNS_PER_MAP_TICK;
  }

  private payOwedSpawn(): void {
    if (this.isOwedBudgetSpent) return;

    if (!this.isUnderNPCCap) {
      this.deferredSpawns = 0;
      return;
    }

    this.mapState.owedSpawnsThisTick++;
    this.deferredSpawns--;
    this.createNPC();
  }

  // triggers on world slow ticks
  public npcTick(): void {
    this.npcs.forEach((npc) => {
      // one bad npc shouldn't skip the rest of the map
      try {
        this.tickNPC(npc);
      } catch (e) {
        consoleError(
          'Spawner:NPCTick',
          e,
          `${npc.name} (${npc.npcId}) @ ${characterLocation(npc)}`,
        );
      }
    });

    if (this.npcs.length === 0 && this.removeWhenNoNPCs) {
      this.removeSelf();
    }
  }

  private tickNPC(npc: INPC): void {
    if (this.removeDeadNPCs && isDead(npc) && !this.replaceNPCDefs[npc.uuid]) {
      this.removeNPC(npc);
      return;
    }

    if (!this.removeDeadNPCs && isDead(npc) && this.replaceNPCDefs[npc.uuid]) {
      if (!this.replaceNPCTicks[npc.uuid]) {
        this.mapState.removeNPC(npc);
      }

      let replaceNPCTicks = this.replaceNPCTicks[npc.uuid] ?? 0;
      replaceNPCTicks += this.tickRate;
      this.replaceNPCTicks[npc.uuid] = replaceNPCTicks;

      if (replaceNPCTicks > this.respawnRate) {
        const npcDef = this.replaceNPCDefs[npc.uuid];
        this.removeNPC(npc);
        this.createNPC({ npcDef });
      }

      return;
    }

    // if the spawner respects player knowledge (generally, monsters do), then we don't trigger unless a player is nearby
    if (this.isNPCUnseen(npc)) return;

    // expired effects come off before the ai acts on an npc that slept
    if (this.sleepingNPCs.delete(npc.uuid)) {
      effectsTick(npc);
    }

    this.npcAI[npc.uuid]!.tick();
    this.npcAI[npc.uuid]!.mechanicTick();
  }

  public getNPCAI(npcUUID: string): IAI {
    return this.npcAI[npcUUID]!;
  }

  public forceSpawnNPC(
    opts: {
      npcId?: string;
      npcDef?: INPCDefinition;
      spawnLoc?: { x: number; y: number };
      createCallback?: (npc: INPC) => void;
    } = {},
  ): INPC | null {
    return this.createNPC(opts);
  }

  private isNPCUnseen(npc: INPC): boolean {
    return (
      this.respectKnowledge &&
      !this.mapState.isThereAnyKnowledgeForXY(npc.x, npc.y)
    );
  }

  // triggers every second, for clearing buffs. agro keeps player-applied effects ticking after they leave
  private buffTick(): void {
    // most spawners are fully asleep, and adding every npc again each second is slow
    const areAllAsleep = this.sleepingNPCs.size === this.npcs.length;

    this.npcs.forEach((npc) => {
      const isUnseen = this.isNPCUnseen(npc);
      if (!isUnseen) this.unseenAgroSeconds.delete(npc.uuid);

      if (isUnseen && (isEmpty(npc.agro) || this.isUnseenAgroDropped(npc))) {
        if (!areAllAsleep) this.sleepingNPCs.add(npc.uuid);
        return;
      }

      this.sleepingNPCs.delete(npc.uuid);
      effectsTick(npc);
    });
  }

  private isUnseenAgroDropped(npc: INPC): boolean {
    // a poison or disease left on it runs to its end first
    if (npc.effects.debuff.some((effect) => effect.endsAt !== -1)) return false;

    const seconds = (this.unseenAgroSeconds.get(npc.uuid) ?? 0) + 1;
    if (seconds <= UNSEEN_AGRO_SECONDS) {
      this.unseenAgroSeconds.set(npc.uuid, seconds);
      return false;
    }

    this.unseenAgroSeconds.delete(npc.uuid);
    agroForgetCharacter(npc, (id) => this.mapState.getCharacterByUUID(id));
    return true;
  }

  private doInitialSpawn() {
    if (this.hasDoneInitialSpawn) return;
    this.hasDoneInitialSpawn = true;

    this.spawnInitialNPCs();
  }

  private spawnInitialNPCs() {
    for (let i = 0; i < this.initialSpawn; i++) {
      if (!this.isUnderNPCCap) continue;
      this.createNPC();
    }

    // npcDefs means we have to maintain these and spawn them all at once
    // primarily this exists for the green spawner
    (this.npcDefs || []).forEach((npcDef) => {
      if (!this.isUnderNPCCap) return;
      this.createNPC({ npcDef });
    });
  }

  private createNPC(
    opts: {
      npcId?: string;
      npcDef?: INPCDefinition;
      spawnLoc?: { x: number; y: number };
      createCallback?: (npc: INPC) => void;
    } = {},
  ): INPC | null {
    if (!this.canBeActive) return null;

    const hasOwnId =
      (this.npcIds?.length ?? 0) > 0 || (this.npcDefs?.length ?? 0) > 0;
    const isGivenNPC = !!opts.npcId || !!opts.npcDef;
    if (!hasOwnId && !isGivenNPC && this.x === 0 && this.y === 0) {
      consoleError(
        'Spawner',
        new Error(
          `No valid npcIds for spawner ${this.name} at ${this.x}, ${this.y} on ${this.map}`,
        ),
      );
      this.removeSelf();
      return null;
    }

    const { npcId, npcDef, createCallback } = opts;

    let chosenNPCDef = npcDef;
    if (!chosenNPCDef) {
      let chosenNPCId = npcId;
      if (!chosenNPCId) {
        chosenNPCId = rngLootChooseWithReplacement(this.npcIds, 1)[0];
      }

      if (chosenNPCId) {
        chosenNPCDef = npcGet(chosenNPCId)!;
      }
    }

    // if we don't have anything, we grab a random npc def rather than picking by id
    if (!chosenNPCDef) {
      chosenNPCDef = sample(this.npcDefs);
    }

    if (!chosenNPCDef) {
      consoleError(
        'Spawner',
        new Error(`Could not get NPC definition for ${this.name}.`),
      );
      return null;
    }

    const npc: INPC = npcCreateFromDefinition(
      this.game,
      chosenNPCDef as INPCDefinition,
    );

    let foundCoordinates = {
      x: opts.spawnLoc?.x ?? chosenNPCDef?.x ?? 0,
      y: opts.spawnLoc?.y ?? chosenNPCDef?.y ?? 0,
    };
    let attempts = 0;

    while (!foundCoordinates.x || !foundCoordinates.y) {
      const x = random(this.x - this.spawnRadius, this.x + this.spawnRadius);
      const y = random(this.y - this.spawnRadius, this.y + this.spawnRadius);

      const isWall = this.mapRef.checkIfActualWallAt(x, y);
      const hasDenseObject = this.mapRef.checkIfDenseObjectAt(x, y);
      const invalidLocation =
        x < 4 ||
        y < 4 ||
        x > this.mapRef.width - 4 ||
        y > this.mapRef.height - 4;

      if (!isWall && !hasDenseObject && !invalidLocation) {
        foundCoordinates = { x, y };
      }

      if (attempts++ > 100) break;
    }

    if (!foundCoordinates.x || !foundCoordinates.y) {
      consoleError(
        'Spawner',
        new Error(
          `Could not place a creature at ${this.x}, ${this.y} - ${this.mapRef.name}`,
        ),
      );
      return null;
    }

    npc.x = foundCoordinates.x;
    npc.y = foundCoordinates.y;
    npc.map = this.mapRef.name;

    let ai = 'default';
    if (this.npcAISettings.length > 0) {
      let aiSettings: any = this.npcAISettings;
      if (!isArray(aiSettings)) aiSettings = [aiSettings];
      ai = sample(aiSettings);
    }

    if (chosenNPCDef.forceAI) {
      ai = chosenNPCDef.forceAI;
    }

    const AIBehavior = aiBehaviorGet(ai);
    if (!AIBehavior) {
      consoleError('Spawner', new Error(`AI setting ${ai} does not exist.`));
      return null;
    }

    const aiInst = new AIBehavior(
      this.game,
      this.mapRef,
      this.mapState,
      this,
      npc,
    );

    npc.shouldStrip = this.shouldStrip;
    npc.shouldEatTier = this.shouldEatTier;
    npc.stripRadius = this.stripRadius;
    npc.stripX = this.stripX || this.x;
    npc.stripY = this.stripY || this.y;

    if (this.isDangerous) {
      effectAdd(npc, '', 'Dangerous');
    }

    equipmentEffectsTryCast(npc);

    this.tryAttribute(npc);
    this.tryElitify(npc);
    visibilityCalculateFOV(npc);

    this.npcCreateCallback?.(npc, this);
    createCallback?.(npc);

    this.addNPC(npc, aiInst, npcDef);

    characterStatTotalsCalculate(npc);

    npc.spawnedAt = Date.now();

    return npc;
  }

  private addNPC(npc: INPC, ai: IAI, npcDef?: INPCDefinition): void {
    this.npcs.push(npc);
    this.npcAI[npc.uuid] = ai;
    this.mapState.addNPC(npc, this);

    if (npcDef) {
      this.replaceNPCDefs[npc.uuid] = npcDef;
    }
  }

  private removeNPC(npc: INPC): void {
    this.npcs = this.npcs.filter((c) => c.uuid !== npc.uuid);
    delete this.npcAI[npc.uuid];
    this.sleepingNPCs.delete(npc.uuid);
    this.unseenAgroSeconds.delete(npc.uuid);
    this.mapState.removeNPC(npc);

    delete this.replaceNPCTicks[npc.uuid];
    delete this.replaceNPCDefs[npc.uuid];
  }

  public getRandomPath(): string {
    if (!this.hasPaths) return '';
    return sample(this.paths) ?? '';
  }

  private removeSelf() {
    this.mapState.removeSpawner(this);
  }

  // make an enemy elite
  private tryElitify(npc: INPC) {
    // can never make elite
    if (this.eliteTickCap <= 0 || npc.hostility === Hostility.Never) return;

    this.currentEliteTick += this.tickRate;

    if (
      !spawnerIsEliteDue(
        this.currentEliteTick,
        this.eliteTickCap,
        random(1, 100),
      )
    ) {
      return;
    }

    this.currentEliteTick = 0;

    npcMakeElite(npc);
  }

  // add a random attribute to an npc
  private tryAttribute(npc: INPC) {
    if (!rollInOneHundred(this.attributeAddChance)) {
      return;
    }
    npcAddAttribute(npc);
  }

  public increaseTick(by = 1) {
    this.currentTick += by * this.tickRate;
  }
}
