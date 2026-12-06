import { LoggerTimer } from 'logger-timer';
import RBush from 'rbush';

import { cloneDeep, extend, get, keyBy, setWith, unset } from 'lodash';

import type {
  IMapState,
  IServerGame,
  ISpawner,
  IWorldMap,
} from '@lotr/interfaces';

import { isDead, isPlayer } from '@lotr/characters';
import { itemPropertyGet, npcScriptGet, spawnerGet } from '@lotr/content';
import type {
  ICharacter,
  IGround,
  IGroundItem,
  INPC,
  IPlayer,
  IPlayerState,
  ISerializableSpawner,
  ISimpleItem,
  ItemClass,
} from '@lotr/interfaces';
import {
  Alignment,
  Allegiance,
  FOVVisibility,
  Hostility,
} from '@lotr/interfaces';
import { fovSourcesChanged } from './fovcache';
import { Spawner } from './spawner';
import {
  transmissionPlayerPatchMarkDirty,
  transmissionPlayerStateMarkDirty,
} from './transmission';
import { pickPathsCompile } from './pickpaths';
import { stateScopePick } from './statediff';
import { worldCharacterAdd, worldCharacterRemove } from './worldstate';

const PLAYER_KEYS = pickPathsCompile([
  'dir',
  'swimLevel',
  'uuid',
  'partyName',
  'name',
  'agro',
  'items.equipment',
  'username',
  'affiliation',
  'allegiance',
  'alignment',
  'baseClass',
  'gender',
  'hp',
  'mp',
  'level',
  'map',
  'x',
  'y',
  'z',
  // the client only reads the effect hash of other characters, and the arrays repeat its entries
  'effects._hash',
  'totalStats.stealth',
  'totalStats.perception',
]);

const NPC_KEYS = pickPathsCompile([
  'dir',
  'uuid',
  'name',
  'sprite',
  'affiliation',
  'allegiance',
  'alignment',
  'baseClass',
  'hp',
  'mp',
  'level',
  'map',
  'x',
  'y',
  'z',
  // the client only reads the effect hash of other characters, and the arrays repeat its entries
  'effects._hash',
  'agro',
  'allegianceReputation',
  'hostility',
  'items.equipment.leftHand',
  'items.equipment.rightHand',
  'items.equipment.armor',
  'items.equipment.robe1',
  'items.equipment.robe2',
  'onlyVisibleTo',
  'totalStats.stealth',
  'totalStats.perception',
  'totalStats.wil',
  'totalStats.cha',
]);

// where each player state's ground was last built; a new state on login starts without one
const groundViewOf = new WeakMap<IPlayerState, string>();

export function groundViewKey(map: string, player: IPlayer): string {
  const view = player.takingOver ?? player;
  return `${map}:${view.x}:${view.y}`;
}

const KNOWLEDGE_RADIUS = 8;

function isOutsideSquare(
  center: { x: number; y: number },
  x: number,
  y: number,
): boolean {
  return (
    Math.abs(x - center.x) > KNOWLEDGE_RADIUS ||
    Math.abs(y - center.y) > KNOWLEDGE_RADIUS
  );
}

interface RBushCharacter {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  uuid: string;
}

export class MapState implements IMapState {
  private spawners: ISpawner[] = [];
  private spawnersById: Record<string, ISpawner> = {};

  private players = new RBush<RBushCharacter>();
  private npcs = new RBush<RBushCharacter>();

  private bushStorage: Record<string, RBushCharacter> = {};

  private npcsByUUID: Record<string, INPC> = {};
  private playersByUUID: Record<string, IPlayer> = {};
  private npcsBySpawner: Record<string, ISpawner> = {};
  private spawnersByName: Record<string, ISpawner> = {};

  private playerKnowledgePositions: Record<
    number,
    Record<number, Record<string, boolean>>
  > = {};

  private openDoors: Record<number, boolean> = {};

  public owedSpawnsThisTick = 0;

  public get allNPCS(): INPC[] {
    return Object.values(this.npcsByUUID);
  }

  public get allPlayers(): IPlayer[] {
    return Object.values(this.playersByUUID);
  }

  public get allSpawners(): ISpawner[] {
    return this.spawners;
  }

  private hasCreatedSpawners = false;
  private timer!: LoggerTimer;

  constructor(
    private game: IServerGame,
    private map: IWorldMap,
  ) {}

  public init() {
    this.timer = new LoggerTimer({
      isActive: !process.env.DISABLE_TIMERS,
      dumpThreshold: 100,
    });

    this.createSpawners();

    this.timer.dumpTimers();
  }

  private createSpawners() {
    if (this.hasCreatedSpawners) return;
    this.hasCreatedSpawners = true;

    this.timer.startTimer(`default-${this.map.name}`);
    this.createDefaultSpawner();
    this.timer.stopTimer(`default-${this.map.name}`);

    this.timer.startTimer(`other-${this.map.name}`);
    this.createOtherSpawners();
    this.timer.stopTimer(`other-${this.map.name}`);
  }

  // create green spawner
  private createDefaultSpawner() {
    if (this.map.allDefaultNPCs.length === 0) return;

    const npcDefs = this.map.allDefaultNPCs
      .map((npc: any) => {
        if (!npc.properties || !npc.properties.tag) {
          throw new Error(
            `NPC on ${this.map.name} ${npc.x / 64},${npc.y / 64 - 1} has no tag!`,
          );
        }

        const npcDefF = npcScriptGet(npc.properties.tag);
        if (!npcDefF) {
          throw new Error(
            `Script ${npc.properties.tag} does not exist for NPC ${npc.name}`,
          );
        }

        const npcDef = cloneDeep(npcDefF);

        npcDef.x = npc.x / 64;
        npcDef.y = npc.y / 64 - 1;
        npcDef.sprite =
          npc.gid - this.map.mapData.tiledJSON.tilesets[3].firstgid;
        npcDef.allegiance = npcDef.allegiance || Allegiance.None;
        npcDef.alignment = npcDef.alignment || Alignment.Neutral;
        npcDef.hostility = npcDef.hostility || Hostility.Never;
        npcDef.name = npc.name || npcDef.name;

        npcDef.extraProps = npc.properties || {};

        return npcDef;
      })
      .filter(Boolean);

    npcDefs.forEach((def: any, i: number) => {
      const spawner = new Spawner(this.game, this.map, this, {
        x: def.x,
        y: def.y,
        map: this.map.name,
        name: `${this.map.name} Green NPC Spawner (${def.name || def.extraProps?.tag || 'Unknown'}|${i})`,
        leashRadius: -1,
        randomWalkRadius: 0,
        initialSpawn: 0,
        maxCreatures: 1,
        respawnRate: 30,
        requireDeadToRespawn: true,
        removeDeadNPCs: false,
        doInitialSpawnImmediately: true,
        eliteTickCap: -1,
        respectKnowledge: false,
        npcDefs: [def],
      } as Partial<Spawner>);

      this.addSpawner(spawner);
    });
  }

  // create mob spawners
  private createOtherSpawners() {
    const spawnerSavedData = this.game.groundManager.getMapSpawners(
      this.map.name,
    );

    this.map.allSpawners.forEach((spawner: any) => {
      const spawnerX = spawner.x / 64;
      const spawnerY = spawner.y / 64 - 1;
      const tag = spawner.properties.tag;
      if (!tag) {
        throw new Error(
          `Spawner ${this.map.name} - ${spawnerX},${spawnerY} has no tag!`,
        );
      }

      const spawnerDataF = spawnerGet(tag);
      if (!spawnerDataF) {
        throw new Error(
          `Tagged spawner ${tag} does not exist (if this is an NPC, it's on the wrong layer).`,
        );
      }

      const spawnerData = cloneDeep(spawnerDataF);

      spawnerData.name = spawner.name;
      spawnerData.x = spawnerX;
      spawnerData.y = spawnerY;
      spawnerData.doInitialSpawnImmediately = spawnerData.initialSpawn > 0;

      if (spawnerData.shouldSerialize) {
        const checkSpawner = spawnerSavedData.find(
          (s) => s.x === spawnerX && s.y === spawnerY,
        );
        if (checkSpawner) {
          spawnerData.currentTick = checkSpawner.currentTick;

          if (spawnerData.currentTick > 0) {
            spawnerData.doInitialSpawnImmediately = false;
          }
        }
      }

      extend(spawnerData, spawner.properties);

      if (spawner.properties.lairName) {
        spawnerData.npcIds = [spawner.properties.lairName];
        spawnerData.respectKnowledge = false;
      }

      if (spawner.properties.resourceName) {
        spawnerData.npcIds = [spawner.properties.resourceName];
      }

      const createdSpawner = new Spawner(
        this.game,
        this.map,
        this,
        spawnerData as Partial<Spawner>,
      );
      createdSpawner.desyncRespawnTimer();
      this.addSpawner(createdSpawner);
    });
  }

  // add spawner to our list of tickable spawners
  public addSpawner(spawner: Spawner) {
    this.spawners.push(spawner);
    this.spawnersById[spawner.id] = spawner;
    this.spawnersByName[spawner.spawnerName] = spawner;
  }

  // remove a dead or useless spawner
  public removeSpawner(spawner: Spawner) {
    this.spawners = this.spawners.filter((x) => x !== spawner);
    if (spawner.id) {
      delete this.spawnersById[spawner.id];
    }

    if (spawner.spawnerName) {
      delete this.spawnersByName[spawner.spawnerName];
    }
  }

  // get all possible serializable spawners for quit
  public getSerializableSpawners(): ISerializableSpawner[] {
    return this.spawners
      .filter((s) => s.canBeSaved)
      .map((s) => ({
        ...s.pos,
        name: s.spawnerName,
        currentTick: s.currentTickForSave,
        areCreaturesDangerous: s.areCreaturesDangerous,
      }));
  }

  // check if door is open
  public isDoorOpen(id: number): boolean {
    return !!this.openDoors[id];
  }

  // open door
  public openDoor(id: number) {
    this.setDoorState(id, true);
  }

  // close door
  public closeDoor(id: number) {
    this.setDoorState(id, false);
  }

  public setDoorState(id: number, state: boolean) {
    this.openDoors[id] = state;

    const door = this.map.findDoorById(id);
    door.density = !state;
    door.opacity = !state;

    // the FOV skip relies on this call to see opacity changes
    this.triggerAndSendUpdateWithFOV(door.x / 64, door.y / 64 - 1);
  }

  // tick spawners (respawn, buffs, etc)
  public steadyTick() {
    this.owedSpawnsThisTick = 0;
    this.spawners.forEach((s, i) => {
      s.steadyTick();
    });
  }

  // tick spawner npcs
  public npcTick() {
    this.spawners.forEach((s) => s.npcTick());
  }

  public isAnyNPCWithId(npcId: string) {
    return Object.values(this.npcsByUUID).find((x) => x.npcId === npcId);
  }

  // get any players that care about x,y
  public getPlayerKnowledgeForXY(x: number, y: number): Record<string, any> {
    return get(this.playerKnowledgePositions, [x, y]);
  }

  // get any players that care about x,y
  public getPlayerObjectsWithKnowledgeForXY(x: number, y: number): IPlayer[] {
    const uuids = Object.keys(get(this.playerKnowledgePositions, [x, y], {}));
    return uuids
      .map((uuid) => this.playersByUUID[uuid])
      .filter(Boolean) as IPlayer[];
  }

  // check if there are any players that care about x,y
  public isThereAnyKnowledgeForXY(x: number, y: number): boolean {
    return (
      Object.keys(get(this.playerKnowledgePositions, [x, y], {})).length !== 0
    );
  }

  // format for rbush
  private toRBushFormat(character: ICharacter): RBushCharacter {
    return {
      minX: character.x,
      minY: character.y,
      maxX: character.x,
      maxY: character.y,
      uuid: character.uuid,
    };
  }

  // query functions

  // get all PLAYERS from the quadtree
  private getPlayersFromQuadtrees(
    ref: { x: number; y: number },
    radius: number = 0,
  ): IPlayer[] {
    return this.players
      .search({
        minX: ref.x - radius,
        maxX: ref.x + radius,
        minY: ref.y - radius,
        maxY: ref.y + radius,
      })
      .map(({ uuid }: any) => this.playersByUUID[uuid])
      .filter(Boolean) as IPlayer[];
  }

  // get all NPCS from the quadtree
  private getNPCsFromQuadtrees(
    ref: { x: number; y: number },
    radius: number = 0,
  ): INPC[] {
    return this.npcs
      .search({
        minX: ref.x - radius,
        maxX: ref.x + radius,
        minY: ref.y - radius,
        maxY: ref.y + radius,
      })
      .map(({ uuid }: any) => this.npcsByUUID[uuid])
      .filter(Boolean) as INPC[];
  }

  // get all PLAYERS AND NPCS from the quadtree
  private getAllTargetsFromQuadtrees(
    ref: { x: number; y: number },
    radius: number = 0,
  ): ICharacter[] {
    return [
      ...this.getPlayersFromQuadtrees(ref, radius),
      ...this.getNPCsFromQuadtrees(ref, radius),
    ];
  }

  // get all PLAYERS in range (simple)
  public getAllPlayersInRange(
    ref: { x: number; y: number },
    radius: number,
  ): IPlayer[] {
    return this.getPlayersFromQuadtrees(ref, radius);
  }

  // get PLAYERS in range (query)
  public getPlayersInRange(
    ref: ICharacter,
    radius: number,
    except: string[] = [],
    useSight = true,
  ): ICharacter[] {
    return this.getPlayersFromQuadtrees(ref, radius).filter(
      (char) =>
        char &&
        !isDead(char) &&
        !except.includes(char.uuid) &&
        this.game.targettingHelper.isVisibleTo(ref, char, useSight),
    );
  }

  // get PLAYERS in range (query, but able to use args from above)
  public getAllInRangeRaw(
    ref: { x: number; y: number },
    radius: number,
    except: string[] = [],
  ): ICharacter[] {
    return this.getAllTargetsFromQuadtrees(ref, radius).filter(
      (char) => char && !except.includes(char.uuid),
    );
  }

  // get ALL characters in range
  public getAllInRange(
    ref: ICharacter,
    radius: number,
    except: string[] = [],
    useSight = true,
  ): ICharacter[] {
    return this.getAllTargetsFromQuadtrees(ref, radius).filter(
      (char) =>
        char &&
        !isDead(char) &&
        !except.includes(char.uuid) &&
        this.game.targettingHelper.isVisibleTo(ref, char, useSight),
    );
  }

  // get ALL characters in range for an AOE
  public getAllInRangeForAOE(
    ref: ICharacter | { x: number; y: number; map: string },
    radius: number,
    except: string[] = [],
  ): ICharacter[] {
    return this.getAllTargetsFromQuadtrees(ref, radius).filter(
      (char) => char && !isDead(char) && !except.includes(char.uuid),
    );
  }

  // get ALL characters in range (even those that can't see ref)
  public getAllInRangeWithoutVisibilityTo(
    ref: ICharacter,
    radius: number,
    except: string[] = [],
  ): ICharacter[] {
    return this.getAllTargetsFromQuadtrees(ref, radius).filter(
      (char) => char && !isDead(char) && !except.includes(char.uuid),
    );
  }

  // get ONLY HOSTILES in range
  public getAllHostilesInRange(
    ref: ICharacter,
    radius: number,
    useSight = true,
  ): ICharacter[] {
    const targets = this.getAllInRange(ref, radius, [], useSight);
    return targets.filter((target: ICharacter) =>
      this.game.targettingHelper.checkTargetForHostility(ref, target),
    );
  }

  // get ONLY HOSTILES that CAN SEE YOU in range
  public getAllHostilesWithoutVisibilityTo(
    ref: ICharacter,
    radius: number,
  ): ICharacter[] {
    const targets = this.getAllInRangeWithoutVisibilityTo(ref, radius);
    return targets.filter((target: ICharacter) =>
      this.game.targettingHelper.checkTargetForHostility(ref, target),
    );
  }

  // get ONLY HOSTILES that CAN SEE YOU in FOV
  public getAllHostilesWithoutVisibilityToInFOV(
    ref: ICharacter,
    radius: number,
  ): ICharacter[] {
    const targets = this.getAllInRangeWithoutVisibilityTo(ref, radius);

    return targets.filter((target: ICharacter) => {
      const inFOV =
        get(ref.fov, [target.x - ref.x, target.y - ref.y]) ===
        FOVVisibility.CanSee;
      return (
        inFOV && this.game.targettingHelper.checkTargetForHostility(ref, target)
      );
    });
  }

  // get ONLY ALLIES in range
  public getAllAlliesInRange(ref: ICharacter, radius: number): ICharacter[] {
    const targets = this.getAllInRange(ref, radius);
    return targets.filter(
      (target: ICharacter) =>
        !this.game.targettingHelper.checkTargetForHostility(ref, target),
    );
  }

  // get TARGETS for an NPC
  public getPossibleTargetsFor(me: INPC, radius = 0): ICharacter[] {
    const targetArray: ICharacter[] = this.getAllInRange(me, radius);

    return targetArray.filter((char: ICharacter) => {
      // no hitting myself
      if (me === char) return false;

      if (!this.game.visibilityHelper.canSeeThroughStealthOf(me, char)) {
        return false;
      }

      if (this.game.targettingHelper.checkTargetForHostility(me, char)) {
        return true;
      }

      return false;
    });
  }

  // state/quadtree functions

  // get the specific players that need to be updated for a particular coordinate
  public getPlayersToUpdate(x: number, y: number): IPlayer[] {
    // eventually, the model may shift to using the knowledge hash, but for now... no
    // return Object.keys(get(this.playerKnowledgePositions, [x, y], {}));
    return this.getPlayersFromQuadtrees({ x, y }, 4);
  }

  // move an NPC or a player without the caller having to figure out which func to call
  public moveNPCOrPlayer(
    character: ICharacter,
    { oldX, oldY }: { oldX: number; oldY: number },
  ): void {
    if (isPlayer(character)) {
      this.movePlayer(character as IPlayer, { oldX, oldY });
    } else {
      this.moveNPC(character as INPC, { oldX, oldY });
    }
  }

  // update all players for a particular coordinate as well as their FOV
  public triggerAndSendUpdate(
    x: number,
    y: number,
    triggeringPlayer?: IPlayer,
  ) {
    const playersToUpdate = this.getPlayersToUpdate(x, y);
    playersToUpdate
      .filter((p) => p !== triggeringPlayer)
      .forEach((p) => {
        this.triggerFullUpdateForPlayer(p);
      });
  }

  // update all players for a particular coordinate
  public triggerAndSendUpdateWithFOV(
    x: number,
    y: number,
    triggeringPlayer?: IPlayer,
  ) {
    fovSourcesChanged(this);

    const playersToUpdate = this.getPlayersToUpdate(x, y);
    playersToUpdate
      .filter((p) => p !== triggeringPlayer)
      .forEach((p) => {
        this.game.visibilityHelper.calculatePlayerFOV(p);
        this.triggerFullUpdateForPlayer(p);
      });
  }

  // trigger a full update for a particular player
  public triggerFullUpdateForPlayer(player: IPlayer) {
    transmissionPlayerStateMarkDirty(player);
    this.onlyUpdatePlayer(player);
  }

  // update only player related stuff
  private onlyUpdatePlayer(player: IPlayer) {
    transmissionPlayerPatchMarkDirty(player);
  }

  // update the entire gamestate for the players fov
  public updateStateForPlayer(player: IPlayer) {
    const state = this.game.playerManager.getPlayerState(player);
    if (!state) return;

    // update players
    this.triggerPlayerUpdateForPlayer(player);

    // update npcs
    this.triggerNPCUpdateForPlayer(player);

    // ground changes in view rebuild it right away, except where a takeover view leaves the knowledge radius
    if (
      player.takingOver ||
      groundViewOf.get(state) !== groundViewKey(this.map.name, player)
    ) {
      this.triggerGroundUpdateForPlayer(player);
    }

    // update doors
    state.openDoors = this.openDoors;
  }

  private triggerPlayerUpdateForPlayer(player: IPlayer) {
    const state = this.game.playerManager.getPlayerState(player);
    if (!state) return;

    const playerX = player.takingOver?.x ?? player.x;
    const playerY = player.takingOver?.y ?? player.y;

    // update players
    const nearbyPlayers = this.players
      .search({
        minX: playerX - 4,
        maxX: playerX + 4,
        minY: playerY - 4,
        maxY: playerY + 4,
      })
      .filter(({ uuid }: any) => uuid !== player.uuid)
      .filter((p: any) =>
        this.game.visibilityHelper.canSeeThroughStealthOf(
          player,
          this.playersByUUID[p.uuid]!,
        ),
      )
      .map(({ uuid }: any) =>
        stateScopePick(this.playersByUUID[uuid], PLAYER_KEYS),
      )
      .filter(Boolean);

    state.players = keyBy(nearbyPlayers, 'uuid');
  }

  private triggerNPCUpdateForPlayer(player: IPlayer) {
    const state = this.game.playerManager.getPlayerState(player);
    if (!state) return;

    const playerX = player.takingOver?.x ?? player.x;
    const playerY = player.takingOver?.y ?? player.y;

    // update players
    const nearbyNPCs = this.npcs
      .search({
        minX: playerX - 4,
        maxX: playerX + 4,
        minY: playerY - 4,
        maxY: playerY + 4,
      })
      .filter((p: any) =>
        this.game.visibilityHelper.canSeeThroughStealthOf(
          player,
          this.npcsByUUID[p.uuid]!,
        ),
      )
      .map(({ uuid }: any) => stateScopePick(this.npcsByUUID[uuid], NPC_KEYS))
      .filter(Boolean);

    state.npcs = keyBy(nearbyNPCs, 'uuid');
  }

  private triggerGroundUpdateForPlayer(player: IPlayer) {
    if (!player) return;

    const state = this.game.playerManager.getPlayerState(player);
    if (!state) return;

    const playerX = player.takingOver?.x ?? player.x;
    const playerY = player.takingOver?.y ?? player.y;

    state.ground = this.getGroundVision(playerX, playerY, 4);
    groundViewOf.set(state, groundViewKey(this.map.name, player));
  }

  // player functions
  public addPlayer(player: IPlayer) {
    this.playersByUUID[player.uuid] = player;

    this.generateKnowledgeRadius(
      { uuid: player.uuid, x: player.x, y: player.y },
      true,
    );

    const rbushPlayer = this.toRBushFormat(player);
    this.bushStorage[player.uuid] = rbushPlayer;

    this.players.insert(rbushPlayer);

    this.triggerAndSendUpdate(player.x, player.y, player);
  }

  public removePlayer(player: IPlayer) {
    delete this.playersByUUID[player.uuid];

    // a walk onto an exit teleport moves x/y without moving the knowledge, which stays on the rbush entry
    const rbushPlayer = this.bushStorage[player.uuid];
    this.generateKnowledgeRadius(
      {
        uuid: player.uuid,
        x: rbushPlayer?.minX ?? player.x,
        y: rbushPlayer?.minY ?? player.y,
      },
      false,
    );

    delete this.bushStorage[player.uuid];

    if (rbushPlayer) {
      this.players.remove(rbushPlayer);
    }

    this.triggerAndSendUpdate(player.x, player.y, player);
  }

  private movePlayer(
    player: IPlayer,
    { oldX, oldY }: { oldX: number; oldY: number },
  ) {
    // this can happen if you join the game while dead and need to teleport between maps
    const rbushPlayer = this.bushStorage[player.uuid];
    if (!rbushPlayer) return;

    this.triggerAndSendUpdate(oldX, oldY, player);

    // the knowledge is centered on the rbush entry, which a teleport mid-walk can leave away from oldX/oldY
    const from = { x: rbushPlayer.minX, y: rbushPlayer.minY };

    this.players.remove(rbushPlayer);

    rbushPlayer.minX = rbushPlayer.maxX = player.x;
    rbushPlayer.minY = rbushPlayer.maxY = player.y;

    this.players.insert(rbushPlayer);

    this.moveKnowledgeRadius(player.uuid, from, player);

    this.triggerAndSendUpdate(player.x, player.y, player);
    this.triggerFullUpdateForPlayer(player);
  }

  // generate a radius that will notify a player anytime something there changes (npc, player, ground, door state)
  private generateKnowledgeRadius(
    player: { uuid: string; x: number; y: number },
    doesKnow: boolean,
  ) {
    const knowledgeRadius = KNOWLEDGE_RADIUS;

    for (
      let x = player.x - knowledgeRadius;
      x <= player.x + knowledgeRadius;
      x++
    ) {
      for (
        let y = player.y - knowledgeRadius;
        y <= player.y + knowledgeRadius;
        y++
      ) {
        if (doesKnow) {
          setWith(
            this.playerKnowledgePositions,
            [x, y, player.uuid],
            true,
            Object,
          );
        } else unset(this.playerKnowledgePositions, [x, y, player.uuid]);
      }
    }
  }

  // only the tiles leaving or entering the square change, the same tiles a full remove and add would leave
  private moveKnowledgeRadius(
    uuid: string,
    from: { x: number; y: number },
    to: { x: number; y: number },
  ) {
    const knowledge = this.playerKnowledgePositions;
    const r = KNOWLEDGE_RADIUS;

    for (let x = from.x - r; x <= from.x + r; x++) {
      for (let y = from.y - r; y <= from.y + r; y++) {
        if (isOutsideSquare(to, x, y)) delete knowledge[x]?.[y]?.[uuid];
      }
    }

    for (let x = to.x - r; x <= to.x + r; x++) {
      for (let y = to.y - r; y <= to.y + r; y++) {
        if (isOutsideSquare(from, x, y)) {
          ((knowledge[x] ??= {})[y] ??= {})[uuid] = true;
        }
      }
    }
  }

  // npc functions
  public addNPC(npc: INPC, spawner: Spawner) {
    this.npcsByUUID[npc.uuid] = npc;
    this.npcsBySpawner[npc.uuid] = spawner;
    worldCharacterAdd(npc);

    const rbushNPC = this.toRBushFormat(npc);
    this.bushStorage[npc.uuid] = rbushNPC;

    this.npcs.insert(rbushNPC);

    this.triggerAndSendUpdate(npc.x, npc.y);
  }

  public removeNPC(npc: INPC) {
    delete this.npcsByUUID[npc.uuid];
    delete this.npcsBySpawner[npc.uuid];
    worldCharacterRemove(npc);

    const rbushNPC = this.bushStorage[npc.uuid];
    delete this.bushStorage[npc.uuid];

    if (rbushNPC) {
      this.npcs.remove(rbushNPC);
    }

    this.triggerAndSendUpdate(npc.x, npc.y);
  }

  private moveNPC(npc: INPC, { oldX, oldY }: { oldX: number; oldY: number }) {
    this.triggerAndSendUpdate(oldX, oldY);

    const rbushNPC = this.bushStorage[npc.uuid];
    if (!rbushNPC) return;

    this.npcs.remove(rbushNPC);

    rbushNPC.minX = rbushNPC.maxX = npc.x;
    rbushNPC.minY = rbushNPC.maxY = npc.y;

    this.npcs.insert(rbushNPC);

    this.triggerAndSendUpdate(npc.x, npc.y);
  }

  public removeAllNPCs() {
    this.allNPCS.forEach((npc) => this.removeNPC(npc));
  }

  public getCharacterByUUID(uuid: string): ICharacter | undefined {
    return this.npcsByUUID[uuid] || this.playersByUUID[uuid];
  }

  public getNPCSpawner(uuid: string): ISpawner | undefined {
    return this.npcsBySpawner[uuid];
  }

  public getNPCSpawnerByName(name: string): ISpawner | undefined {
    return this.spawnersByName[name];
  }

  public getNPCSpawnersByName(name: string): ISpawner[] {
    return this.spawners.filter((x) => x.spawnerName === name);
  }

  // GROUND FUNCTIONS
  public getGroundVision(x: number, y: number, radius = 4): IGround {
    return this.game.groundManager.getGroundAround(this.map.name, x, y, radius);
  }

  // add multiple items to the ground across various x/y
  public addItemsToGroundSpread(
    itemlocs: Array<{ x: number; y: number; item: ISimpleItem }>,
    center: { x: number; y: number },
    radius = 0,
    forceSave = false,
  ): void {
    itemlocs.forEach((ref) => {
      const destroyOnDrop = itemPropertyGet(ref.item, 'destroyOnDrop');
      if (destroyOnDrop) return;

      this.game.groundManager.addItemToGround(
        this.map.name,
        ref.x,
        ref.y,
        ref.item,
        forceSave,
      );
    });

    // if player knowledge x/y, update ground
    for (let x = center.x - radius; x <= center.x + radius; x++) {
      for (let y = center.y - radius; y <= center.y + radius; y++) {
        this.triggerGroundUpdateInRadius(x, y);
      }
    }
  }

  // add multiple items to the ground at x/y
  public addItemsToGround(
    x: number,
    y: number,
    items: ISimpleItem[],
    forceSave = false,
  ): void {
    items.forEach((item) => {
      const destroyOnDrop = itemPropertyGet(item, 'destroyOnDrop');
      if (destroyOnDrop) return;

      this.game.groundManager.addItemToGround(
        this.map.name,
        x,
        y,
        item,
        forceSave,
      );
    });

    // if player knowledge x/y, update ground
    this.triggerGroundUpdateInRadius(x, y);
  }

  // add a single item to the ground at x/y
  public addItemToGround(
    x: number,
    y: number,
    item: ISimpleItem,
    forceSave = false,
  ): void {
    const destroyOnDrop = itemPropertyGet(item, 'destroyOnDrop');
    if (destroyOnDrop) return;

    this.game.groundManager.addItemToGround(
      this.map.name,
      x,
      y,
      item,
      forceSave,
    );

    // if player knowledge x/y, update ground
    this.triggerGroundUpdateInRadius(x, y);
  }

  public getEntireGround(
    x: number,
    y: number,
  ): Record<ItemClass, IGroundItem[]> {
    return this.game.groundManager.getEntireGround(this.map.name, x, y);
  }

  public getItemsFromGround(
    x: number,
    y: number,
    itemClass: ItemClass,
    uuid?: string,
  ): IGroundItem[] {
    return this.game.groundManager.getItemsFromGround(
      this.map.name,
      x,
      y,
      itemClass,
      uuid,
    );
  }

  public removeItemsFromGround(
    x: number,
    y: number,
    items: IGroundItem[],
  ): void {
    items.forEach((item) => {
      const itemClass = itemPropertyGet(item.item, 'itemClass');
      if (!itemClass) return;

      this.game.groundManager.removeItemFromGround(
        this.map.name,
        x,
        y,
        itemClass as ItemClass,
        item.item.uuid,
        item.count,
      );
    });

    // if player knowledge x/y, update ground
    this.triggerGroundUpdateInRadius(x, y);
  }

  public removeItemFromGround(
    x: number,
    y: number,
    itemClass: ItemClass,
    uuid: string,
    count = 1,
  ): void {
    this.game.groundManager.removeItemFromGround(
      this.map.name,
      x,
      y,
      itemClass,
      uuid,
      count,
    );

    // if player knowledge x/y, update ground
    this.triggerGroundUpdateInRadius(x, y);
  }

  // update all npcs for players in radius
  public triggerNPCAndPlayerUpdateInRadius(x: number, y: number) {
    this.getPlayerObjectsWithKnowledgeForXY(x, y).forEach((player) => {
      this.triggerNPCUpdateForPlayer(player);
      this.triggerPlayerUpdateForPlayer(player);
    });
  }

  // update all npcs for players in radius
  public triggerNPCUpdateInRadius(x: number, y: number) {
    this.getPlayerObjectsWithKnowledgeForXY(x, y).forEach((player) =>
      this.triggerNPCUpdateForPlayer(player),
    );
  }

  // update all players for players in radius
  public triggerPlayerUpdateInRadius(x: number, y: number) {
    this.getPlayerObjectsWithKnowledgeForXY(x, y).forEach((player) =>
      this.triggerPlayerUpdateForPlayer(player),
    );
  }

  // update all players for players in radius
  public triggerGroundUpdateInRadius(x: number, y: number) {
    this.getPlayerObjectsWithKnowledgeForXY(x, y).forEach((player) =>
      this.triggerGroundUpdateForPlayer(player),
    );
  }

  // each player that knows any of the points rebuilds once
  public triggerGroundUpdateAt(points: Array<{ x: number; y: number }>) {
    const players = new Set<IPlayer>();
    points.forEach(({ x, y }) =>
      this.getPlayerObjectsWithKnowledgeForXY(x, y).forEach((player) =>
        players.add(player),
      ),
    );
    players.forEach((player) => this.triggerGroundUpdateForPlayer(player));
  }

  // handle a map event
  public handleEvent(event: string, trigger: ICharacter): void {
    this.game.worldManager
      .getMapScript(this.map.name)
      ?.handleEvent(this.game, event, { trigger });
  }
}
