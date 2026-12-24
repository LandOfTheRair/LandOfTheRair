/* eslint-disable @typescript-eslint/consistent-type-imports */

import { Injectable } from 'injection-js';
import { LoggerTimer } from 'logger-timer';

import { aiRegisterAll } from '@lotr/ai';
import { effectsRegisterAll, spellsRegisterAll } from '@lotr/magic';
import { settingIsAIActive } from '@lotr/content';
import {
  tickNextAt,
  tickProfiler,
  tickProfilerFormat,
  worldMapStateGet,
  wsSetHandler,
  type TickProfilerSummary,
  worldMapNPCTick,
  worldMapSpawnerTick,
  worldMapSteadyTick,
  worldMapsActiveGet,
  worldMapsActiveHashGet,
  worldMapsInitAll,
  partyTick,
  dynamicEventTick,
  dynamicEventsLoad,
  playerSaveAll,
  rngDungeonsGenerate,
  rngDungeonTick,
  movementSettingsLoad,
} from '@lotr/core';
import type { IServerGame, IWebsocketCommandHandler } from '@lotr/interfaces';
import {
  consoleError,
  consoleLog,
  consoleWarn,
  setCrashContextTick,
} from '@lotr/logger';
import { darknessCheckAll } from '@lotr/visibility';
import { EventEmitter, once } from 'events';
import { GameEvent } from '../../interfaces';
import type { BaseService } from '../../models/BaseService';
import { EmailHelper } from '../account';
import { ContentLoader, WorldManager } from '../data';
import { ModKitManager } from '../data/ModKitManager';
import { TestHelper } from '../data/TestHelper';
import { CommandHandler, PlayerManager } from '../game';
import { DiscordHelper, LobbyManager } from '../lobby';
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
import { worldPlayerCount } from '@lotr/core';
import {
  dbWorldRunningGet,
  dbWorldRunningSave,
  dbWorldStoppedSave,
  dbConnect,
  dbLogEntryAdd,
} from '@lotr/db';
import {
  corpseTick,
  groundAllSave,
  groundLoad,
  groundSettingsLoad,
  groundTick,
} from '@lotr/ground';
import { guildsAutoCreate, guildsLoad } from '@lotr/guilds';

@Injectable()
export class Game implements IServerGame {
  private ticksElapsed = 1;
  private nextTickAt = 0;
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
    public modkitManager: ModKitManager,
    public contentLoader: ContentLoader,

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

    public lobbyManager: LobbyManager,

    public commandHandler: CommandHandler,

    public playerManager: PlayerManager,
    public worldManager: WorldManager,
    public discordHelper: DiscordHelper,

    public testHelper: TestHelper,
  ) {}

  public async init(wsCmdHandler: IWebsocketCommandHandler) {
    // this.gameEvents.setMaxListeners(100);

    await dbConnect('GAME');
    consoleLog('Game:Init', 'Initializing game...');

    wsSetHandler(wsCmdHandler);
    aiRegisterAll();

    const servicesByPriority: Partial<Record<GameEvent, (keyof Game)[]>> = {
      // these must come first, they are too widely-utilized
      [GameEvent.InitCritical]: ['modkitManager', 'contentLoader'],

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
        'worldManager',
        'discordHelper',
      ],

      // these have init functions that do something, but nothing awaitable
      [GameEvent.InitNormal]: ['commandHandler', 'playerManager'],

      // these don't really have anything special, and can be initialized whenever, as their value is mostly at runtime
      [GameEvent.InitChill]: ['testHelper'],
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

    // a rejection inside an event listener would leave startup waiting on GameStarted forever
    let failInit: (e: unknown) => void = () => {};
    const initFailed = new Promise<never>((_, reject) => (failInit = reject));
    const phase = (event: GameEvent, run: () => Promise<void>) =>
      this.gameEvents.once(event, () => run().catch(failInit));

    phase(GameEvent.InitCritical, async () => {
      const allPromises = (
        servicesByPriority[GameEvent.InitCritical] ?? []
      ).map((service) => initService('Critical', service));

      await Promise.all(allPromises);

      this.emit(GameEvent.InitImportant);
    });

    phase(GameEvent.InitImportant, async () => {
      const allPromises = (
        servicesByPriority[GameEvent.InitImportant] ?? []
      ).map((service) => initService('Important', service));

      await Promise.all(allPromises);

      this.emit(GameEvent.InitModerate);
    });

    phase(GameEvent.InitModerate, async () => {
      const allPromises = [
        groundLoad().then(groundSettingsLoad),
        ...(servicesByPriority[GameEvent.InitModerate] ?? []).map((service) =>
          initService('Moderate', service),
        ),
        guildsLoad().then(guildsAutoCreate),
        dynamicEventsLoad(),
      ];

      await Promise.all(allPromises);

      this.emit(GameEvent.InitNormal);
    });

    phase(GameEvent.InitNormal, async () => {
      effectsRegisterAll(this);
      spellsRegisterAll(this);

      this.addGameEventOnce(GameEvent.GameStarted, () =>
        rngDungeonsGenerate(this),
      );

      const allPromises = (servicesByPriority[GameEvent.InitNormal] ?? []).map(
        (service) => initService('Normal', service),
      );

      await Promise.all(allPromises);

      this.emit(GameEvent.InitChill);
    });

    phase(GameEvent.InitChill, async () => {
      movementSettingsLoad();

      const allPromises = (servicesByPriority[GameEvent.InitChill] ?? []).map(
        (service) => initService('Chill', service),
      );

      await Promise.all(allPromises);

      this.emit(GameEvent.GameStarted);
    });

    this.emit(GameEvent.InitCritical);

    // listed first so a GameStarted listener that throws still fails startup
    await Promise.race([
      initFailed,
      once(this.gameEvents, GameEvent.GameStarted),
    ]);

    timer.dumpTimers();

    if (dbWorldRunningGet()) {
      consoleWarn(
        'Game:Init',
        'Warning: the last shutdown was unsafe. Data may have been lost.',
      );
    }

    dbWorldRunningSave();

    this.setupEmergencyHandlers();

    this.isReady = true;

    worldMapsInitAll();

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
      consoleLog('Game:Exit', `Game is dying, exit code ${code}`);
    });
  }

  // signals only reach the main thread, which asks this worker to save before exiting
  public async saveBeforeShutdown(): Promise<void> {
    consoleLog('Game:Exit', 'Beginning save of players and ground...');
    await Promise.all([playerSaveAll(), groundAllSave(), dbWorldStoppedSave()]);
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
      setCrashContextTick(this.ticksElapsed);
      tickProfiler.tickStart();
      timer.startTimer(`gameloop-${now}`);

      // fast tick actions
      if (this.ticksElapsed % 2 === 0) {
        section('fastTick', () => this.playerManager.fastTick(timer, trueTick));
      }

      // slow tick actions
      if (this.ticksElapsed % 10 === 0) {
        section('slowTick', () => this.playerManager.slowTick(timer, trueTick));
        section('groundTick', () => groundTick(timer, worldMapsActiveGet()));
        section('partyTick', () => partyTick(timer));
      }

      // spawner tick - manage/generate spawners
      if (this.ticksElapsed % 5 === 0) {
        section('spawnerTick', () => worldMapSpawnerTick(timer));
      }

      // world steady tick actions
      if (this.ticksElapsed % 10 === 0) {
        section('steadyTick', () => worldMapSteadyTick(timer));
      }

      // map ticks (npcs), one tick after the steady tick so the heaviest sections don't stack on one tick
      if (this.ticksElapsed % 20 === 1 && settingIsAIActive()) {
        section('npcTick', () => worldMapNPCTick(timer));
      }

      // map ticks (corpses) & event tick
      if (this.ticksElapsed % 50 === 0) {
        section('corpseTick', () =>
          corpseTick(timer, worldMapsActiveHashGet()),
        );
        section('darknessTick', () => darknessCheckAll());
        section('dynamicEventTick', () => dynamicEventTick(this, timer));
        section('rngDungeonTick', () => rngDungeonTick(this, timer));
      }

      timer.stopTimer(`gameloop-${now}`);
      timer.dumpTimers((str) => {
        dbLogEntryAdd(str).catch((e) => consoleError('Game:TimerDump', e));
      });

      tickProfiler.tickEnd();
      this.tryReportTickProfile();
    } finally {
      // always move on to the next tick; rerunning this one would make everything act twice
      this.ticksElapsed++;
      this.nextTickAt = tickNextAt(this.nextTickAt, Date.now(), 100);
      setTimeout(() => this.loop(), this.nextTickAt - Date.now());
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
      const activeMaps = worldMapsActiveGet();
      const npcs = activeMaps.reduce(
        (acc, map) => acc + (worldMapStateGet(map)?.allNPCS.length ?? 0),
        0,
      );

      const mem = process.memoryUsage();

      const summary = tickProfiler.snapshot({
        playersOnline: worldPlayerCount(),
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
