/* eslint-disable @typescript-eslint/consistent-type-imports */

import { Injectable } from 'injection-js';
import { LoggerTimer } from 'logger-timer';

import { settingIsAIActive } from '@lotr/content';
import {
  tickProfiler,
  tickProfilerFormat,
  worldMapStateGet,
  wsSetHandler,
  type TickProfilerSummary,
} from '@lotr/core';
import type { IServerGame } from '@lotr/interfaces';
import { consoleError, consoleLog, consoleWarn } from '@lotr/logger';
import { darknessCheckAll } from '@lotr/visibility';
import { EventEmitter, once } from 'events';
import type { IWebsocketCommandHandler } from '../../interfaces';
import { GameEvent } from '../../interfaces';
import type { BaseService } from '../../models/BaseService';
import { EmailHelper, SubscriptionHelper } from '../account';
import {
  AchievementsHelper,
  CharacterHelper,
  CombatHelper,
  DamageHelperMagic,
  DamageHelperOnesided,
  DamageHelperPhysical,
  DeathHelper,
  DialogActionHelper,
  EffectHelper,
  InteractionHelper,
  InventoryHelper,
  ItemHelper,
  LockerHelper,
  MigrationHelper,
  MovementHelper,
  NPCHelper,
  PlayerHelper,
  QuestHelper,
  StealHelper,
  TargettingHelper,
  TeleportHelper,
  TraitHelper,
  TrapHelper,
  VisibilityHelper,
} from '../character';
import { PartyHelper } from '../character/PartyHelper';
import { PartyManager } from '../character/PartyManager';
import {
  ContentLoader,
  CorpseManager,
  EffectManager,
  GroundManager,
  ItemCreator,
  NPCCreator,
  SpellManager,
  WorldManager,
} from '../data';
import { ModKitManager } from '../data/ModKitManager';
import { TestHelper } from '../data/TestHelper';
import { CommandHandler, MessageHelper, PlayerManager } from '../game';
import { DynamicEventHelper, HolidayHelper, LootHelper } from '../game/tools';
import { GuildManager } from '../guild';
import { CharacterRoller, DiscordHelper, LobbyManager } from '../lobby';
import { RNGDungeonGenerator, RNGDungeonManager } from '../rng';
import { Database } from './Database';
import {
  AccountDB,
  CharacterDB,
  EventsDB,
  GroundDB,
  GuildLogsDB,
  GuildsDB,
  LogsDB,
  MarketDB,
  RedeemableDB,
  WorldDB,
} from './db';
import { LoggerInitializer } from './LoggerInitializer';

@Injectable()
export class Game implements IServerGame {
  private ticksElapsed = 1;
  private isReady = false;

  public get isGameReady() {
    return this.isReady;
  }

  private readonly gameEvents = new EventEmitter();

  // how often (ms) to log/emit an aggregated tick profile. 0 disables reporting.
  private readonly tickProfileReportMs =
    (process.env.TICK_PROFILE_SECONDS !== undefined
      ? +process.env.TICK_PROFILE_SECONDS
      : 60) * 1000 || 0;

  private readonly tickProfileListeners: Array<
    (summary: TickProfilerSummary) => void
  > = [];

  constructor(
    public loggerInitializer: LoggerInitializer,

    public modkitManager: ModKitManager,
    public contentLoader: ContentLoader,

    public db: Database,

    public logsDB: LogsDB,
    public accountDB: AccountDB,
    public characterDB: CharacterDB,
    public worldDB: WorldDB,
    public marketDB: MarketDB,
    public groundDB: GroundDB,
    public eventsDB: EventsDB,
    public redeemableDB: RedeemableDB,
    public guildLogsDB: GuildLogsDB,
    public guildsDB: GuildsDB,

    public emailHelper: EmailHelper,

    public migrationHelper: MigrationHelper,
    public effectManager: EffectManager,
    public corpseManager: CorpseManager,
    public lobbyManager: LobbyManager,
    public subscriptionHelper: SubscriptionHelper,
    public characterRoller: CharacterRoller,
    public itemCreator: ItemCreator,
    public dialogActionHelper: DialogActionHelper,
    public npcCreator: NPCCreator,

    public deathHelper: DeathHelper,
    public targettingHelper: TargettingHelper,
    public teleportHelper: TeleportHelper,
    public damageHelperOnesided: DamageHelperOnesided,
    public damageHelperMagic: DamageHelperMagic,
    public damageHelperPhysical: DamageHelperPhysical,
    public combatHelper: CombatHelper,
    public questHelper: QuestHelper,
    public lootHelper: LootHelper,
    public holidayHelper: HolidayHelper,
    public movementHelper: MovementHelper,
    public visibilityHelper: VisibilityHelper,
    public interactionHelper: InteractionHelper,
    public itemHelper: ItemHelper,
    public npcHelper: NPCHelper,
    public characterHelper: CharacterHelper,
    public playerHelper: PlayerHelper,
    public inventoryHelper: InventoryHelper,
    public effectHelper: EffectHelper,
    public groundManager: GroundManager,
    public spellManager: SpellManager,
    public lockerHelper: LockerHelper,
    public partyHelper: PartyHelper,
    public partyManager: PartyManager,
    public trapHelper: TrapHelper,
    public achievementsHelper: AchievementsHelper,

    public messageHelper: MessageHelper,
    public dynamicEventHelper: DynamicEventHelper,
    public traitHelper: TraitHelper,
    public stealHelper: StealHelper,
    public commandHandler: CommandHandler,

    public playerManager: PlayerManager,
    public worldManager: WorldManager,
    public discordHelper: DiscordHelper,
    public rngDungeonGenerator: RNGDungeonGenerator,
    public rngDungeonManager: RNGDungeonManager,

    public guildManager: GuildManager,

    public testHelper: TestHelper,
  ) {}

  public async init(wsCmdHandler: IWebsocketCommandHandler) {
    // this.gameEvents.setMaxListeners(100);

    await this.db.tryConnect('GAME');
    consoleLog('Game:Init', 'Initializing game...');

    wsSetHandler(wsCmdHandler);

    const servicesByPriority: Partial<Record<GameEvent, (keyof Game)[]>> = {
      // these must come first, they are too widely-utilized
      [GameEvent.InitCritical]: [
        'loggerInitializer',
        'modkitManager',
        'contentLoader',
        'db',
      ],

      // these come second, and are fairly important. right now, that is relegated to databases
      [GameEvent.InitImportant]: [
        'logsDB',
        'worldDB',
        'marketDB',
        'characterDB',
        'accountDB',
        'groundDB',
        'eventsDB',
        'redeemableDB',
        'guildLogsDB',
        'guildsDB',
      ],

      // these have init functions that have promises in them, or other big blobs of logic
      [GameEvent.InitModerate]: [
        'emailHelper',
        'lobbyManager',
        'subscriptionHelper',
        'groundManager',
        'dynamicEventHelper',
        'worldManager',
        'discordHelper',
        'guildManager',
      ],

      // these have init functions that do something, but nothing awaitable
      [GameEvent.InitNormal]: [
        'effectManager',
        'holidayHelper',
        'playerHelper',
        'inventoryHelper',
        'spellManager',
        'achievementsHelper',
        'commandHandler',
        'playerManager',
        'rngDungeonGenerator',
        'rngDungeonManager',
      ],

      // these don't really have anything special, and can be initialized whenever, as their value is mostly at runtime
      [GameEvent.InitChill]: [
        'migrationHelper',
        'corpseManager',
        'characterRoller',
        'itemCreator',
        'dialogActionHelper',
        'npcCreator',
        'deathHelper',
        'targettingHelper',
        'teleportHelper',
        'damageHelperOnesided',
        'damageHelperMagic',
        'damageHelperPhysical',
        'combatHelper',
        'questHelper',
        'lootHelper',
        'movementHelper',
        'visibilityHelper',
        'interactionHelper',
        'characterHelper',
        'itemHelper',
        'npcHelper',
        'effectHelper',
        'lockerHelper',
        'partyHelper',
        'partyManager',
        'trapHelper',
        'messageHelper',
        'traitHelper',
        'stealHelper',
        'testHelper',
      ],
    };

    const timer = new LoggerTimer({
      isActive: !process.env.DISABLE_TIMERS,
      dumpThreshold: 100,
    });

    const initService = async (severity: string, serviceKey: string) => {
      consoleLog(`Game:Init:${severity}`, `Initializing ${serviceKey}...`);

      const service = this[serviceKey] as BaseService;

      service.game = this;

      timer.startTimer(`init-${serviceKey}`);
      await service.init();
      timer.stopTimer(`init-${serviceKey}`);
    };

    this.gameEvents.once(GameEvent.InitCritical, async () => {
      const allPromises = (
        servicesByPriority[GameEvent.InitCritical] ?? []
      ).map((service) => initService('Critical', service));

      await Promise.all(allPromises);

      this.emit(GameEvent.InitImportant);
    });

    this.gameEvents.once(GameEvent.InitImportant, async () => {
      const allPromises = (
        servicesByPriority[GameEvent.InitImportant] ?? []
      ).map((service) => initService('Important', service));

      await Promise.all(allPromises);

      this.emit(GameEvent.InitModerate);
    });

    this.gameEvents.once(GameEvent.InitModerate, async () => {
      const allPromises = (
        servicesByPriority[GameEvent.InitModerate] ?? []
      ).map((service) => initService('Moderate', service));

      await Promise.all(allPromises);

      this.emit(GameEvent.InitNormal);
    });

    this.gameEvents.once(GameEvent.InitNormal, async () => {
      const allPromises = (servicesByPriority[GameEvent.InitNormal] ?? []).map(
        (service) => initService('Normal', service),
      );

      await Promise.all(allPromises);

      this.emit(GameEvent.InitChill);
    });

    this.gameEvents.once(GameEvent.InitChill, async () => {
      const allPromises = (servicesByPriority[GameEvent.InitChill] ?? []).map(
        (service) => initService('Chill', service),
      );

      await Promise.all(allPromises);

      this.emit(GameEvent.GameStarted);
    });

    this.emit(GameEvent.InitCritical);

    await once(this.gameEvents, GameEvent.GameStarted);

    timer.dumpTimers();

    if (this.worldDB.running) {
      consoleWarn(
        'Game:Init',
        'Warning: the last shutdown was unsafe. Data may have been lost.',
      );
    }

    this.worldDB.saveRunning();

    this.setupEmergencyHandlers();

    this.isReady = true;

    this.worldManager.initAllMaps();

    // don't let startup time count towards the first profile window
    tickProfiler.reset();
    this.loop();
  }

  private emit(event: GameEvent): void {
    consoleLog('Game:Event', `Emitting: ${event}`);
    this.gameEvents.emit(event);
  }

  private setupEmergencyHandlers() {
    consoleLog('Game:Failsafe', 'Emergency handler registered.');
    process.on('exit', (code) => {
      consoleLog('Game:Exit', 'Game is dying');
      console.log(`About to exit with code: ${code}`);
    });
  }

  // signals only reach the main thread, which asks this worker to save before exiting
  public async saveBeforeShutdown(): Promise<void> {
    consoleLog('Game:Exit', 'Beginning save of players and ground...');
    await Promise.all([
      this.playerManager.saveAllPlayers(),
      this.groundManager.saveAllGround(),
      this.worldDB.saveStopped(),
    ]);
    consoleLog('Game:Exit', 'Finished save of players and ground.');
  }

  public addGameEvent(event: GameEvent, callback: () => void): void {
    this.gameEvents.on(event, callback);
  }

  public addGameEventOnce(event: GameEvent, callback: () => void): void {
    this.gameEvents.once(event, callback);
  }

  private loop() {
    const trueTick = this.ticksElapsed / 10;

    const timer = new LoggerTimer({
      isActive: !process.env.DISABLE_TIMERS,
      dumpThreshold: 250,
    });

    const now = Date.now();

    // time a section with both the slow-tick dumper and the aggregate profiler
    const section = (name: string, fn: () => void) => {
      timer.startTimer(`${name}-${now}`);
      try {
        tickProfiler.time(name, fn);
      } catch (e) {
        // one failing system shouldn't skip the rest of the tick
        consoleError(`CrashRecovery:${name}`, e as Error);
      } finally {
        timer.stopTimer(`${name}-${now}`);
      }
    };

    try {
      tickProfiler.tickStart();
      timer.startTimer(`gameloop-${now}`);

      // fast tick actions
      if (this.ticksElapsed % 2 === 0) {
        section('fastTick', () => this.playerManager.fastTick(timer, trueTick));
      }

      // slow tick actions
      if (this.ticksElapsed % 10 === 0) {
        section('slowTick', () => this.playerManager.slowTick(timer, trueTick));
        section('groundTick', () => this.groundManager.tick(timer));
        section('partyTick', () => this.partyManager.tick(timer));
      }

      // spawner tick - manage/generate spawners
      if (this.ticksElapsed % 5 === 0) {
        section('spawnerTick', () => this.worldManager.spawnerTick(timer));
      }

      // world steady tick actions
      if (this.ticksElapsed % 10 === 0) {
        section('steadyTick', () => this.worldManager.steadyTick(timer));
      }

      // map ticks (npcs), one tick after the steady tick so the heaviest sections don't stack on one tick
      if (this.ticksElapsed % 20 === 1 && settingIsAIActive()) {
        section('npcTick', () => this.worldManager.npcTick(timer));
      }

      // map ticks (corpses) & event tick
      if (this.ticksElapsed % 50 === 0) {
        section('corpseTick', () => this.corpseManager.tick(timer));
        section('darknessTick', () => darknessCheckAll());
        section('dynamicEventTick', () => this.dynamicEventHelper.tick(timer));
        section('rngDungeonTick', () => this.rngDungeonManager.tick(timer));
      }

      timer.stopTimer(`gameloop-${now}`);
      timer.dumpTimers((str) => {
        this.logsDB.addLogEntry(str);
      });

      tickProfiler.tickEnd();
      this.tryReportTickProfile();
    } finally {
      // always move on to the next tick; rerunning this one would make everything act twice
      this.ticksElapsed++;
      setTimeout(() => this.loop(), 100);
    }
  }

  // register a listener for periodic tick profile summaries
  public onTickProfile(callback: (summary: TickProfilerSummary) => void) {
    this.tickProfileListeners.push(callback);
  }

  private tryReportTickProfile() {
    if (this.tickProfileReportMs <= 0) return;
    if (tickProfiler.windowElapsedMs < this.tickProfileReportMs) return;

    try {
      const activeMaps = this.worldManager.currentlyActiveMaps;
      const npcs = activeMaps.reduce(
        (acc, map) => acc + (worldMapStateGet(map)?.allNPCS.length ?? 0),
        0,
      );

      const mem = process.memoryUsage();

      const summary = tickProfiler.snapshot({
        playersOnline: this.playerManager.numPlayersOnline(),
        activeMaps: activeMaps.length,
        activeMapNPCs: npcs,
        heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
        rssMB: Math.round(mem.rss / 1024 / 1024),
      });

      consoleLog('Game:TickProfile', tickProfilerFormat(summary));
      this.tickProfileListeners.forEach((cb) => cb(summary));
    } catch (e) {
      consoleError('Game:TickProfile', e as Error);
    } finally {
      tickProfiler.reset();
    }
  }
}
