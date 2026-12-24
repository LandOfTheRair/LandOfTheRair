import {
  movementDance,
  movementMoveRandomly,
  movementMoveTowards,
  movementPathfind,
  movementStepsTake,
} from '@lotr/core';
import { groundItemAdd, groundItemsAtPositionGet } from '@lotr/ground';
import {
  clamp,
  difference,
  isString,
  maxBy,
  pick,
  random,
  sample,
  shuffle,
  size,
  uniq,
  uniqBy,
} from 'lodash';

import type {
  IAI,
  ICharacter,
  IMapState,
  INPC,
  IServerGame,
  ISpawner,
  IWorldMap,
  PhysicalAttackArgs,
  SoundEffect,
  Rollable,
} from '@lotr/interfaces';
import {
  Allegiance,
  Direction,
  GameAction,
  Hostility,
  ItemClass,
  ItemSlot,
  NPCTriggerType,
  Stat,
} from '@lotr/interfaces';

import type { SkillCommand } from '@lotr/core';

import {
  canAct,
  getStat,
  heal,
  healToFull,
  isDead,
  manaToFull,
  npcAttackDamageGet,
  npcTick,
  npcZeroTimesGet,
} from '@lotr/characters';
import { isShield, itemPropertyGet, itemReroll } from '@lotr/content';
import { consoleWarn, logCrashContextEntry } from '@lotr/logger';
import {
  oneInX,
  rollInOneHundred,
  rngLootChooseWithReplacement,
} from '@lotr/rng';
import {
  directionFromText,
  directionToOffset,
  distanceFrom,
  positionStepsTaken,
} from '@lotr/shared';
import { visibilityCalculateFOV } from '@lotr/visibility';
import { worldMapStateGetForCharacter } from '@lotr/world';
import { wsSendToSocket } from '@lotr/transmission';
import { inventoryRemoveItemsFromSackByUUID } from '@lotr/inventory';
import { messageSendLogToRadius } from '@lotr/messages';
import { equipmentSlotSet } from '@lotr/equipment';
import { agroAdd } from '@lotr/core';
import { commandRegistryGet } from '@lotr/core';

// a route that stays blocked this long is given up on, so a bad path cannot freeze an npc
const PATH_BLOCKED_TICKS_MAX = 5;

export class DefaultAIBehavior implements IAI {
  private path!: Array<{ x: number; y: number }>;
  private randomWalkRadius!: number;
  private leashRadius!: number;
  private pathDisrupted: { x: number; y: number } | null = null;
  private currentTick = 0;
  protected startLoc!: { x: number; y: number };

  // private didNPCHaveRightHandAtSpawn: boolean;
  private stanceCooldown = 0;
  private messageCooldown = 0;

  private highestAgro: ICharacter | undefined | undefined;
  private currentTarget: ICharacter | undefined | undefined;

  private ticksSinceSeen: Record<string, number> = {};
  private chillTicks = 0;
  private pathBlockedTicks = 0;
  private friendlySkills = { count: -1, hasAny: false };

  public get dialogParser() {
    return this.npc.dialogParser;
  }

  constructor(
    protected game: IServerGame,
    protected map: IWorldMap,
    protected mapState: IMapState,
    protected spawner: ISpawner,
    protected npc: INPC & { dialogParser?: boolean },
  ) {
    this.init();
  }

  tick() {
    const npc = this.npc;
    this.currentTick++;

    if (isDead(npc)) return;

    this.trySendMessage();

    if (npc.owner) {
      Object.assign(npc.agro, npc.owner.agro ?? {});
    }

    (npc.behaviors || []).forEach((beh) => beh.tick(this.game, npc));

    npcTick(npc, this.currentTick);

    if (canAct(npc)) {
      this.adjustTargetting();
      this.attemptMove();
    } else {
      movementDance(this.game, npc);
    }

    if (this.stanceCooldown > 0) this.stanceCooldown--;
    this.highestAgro = undefined;
    this.currentTarget = undefined;

    if (npc.takenOverBy) {
      wsSendToSocket(npc.takenOverBy.username, {
        action: GameAction.GamePatchPlayer,
        player: {
          name: npc.name,
          items: npc.items,
          x: npc.x,
          y: npc.y,
          fov: npc.fov,
          effects: npc.effects,
          hp: npc.hp,
          mp: npc.mp,
          dir: npc.dir,
          sprite: npc.sprite,
          baseClass: npc.baseClass,
          level: npc.level,
          stats: npc.stats,
          skills: npc.skills,
        },
      });
    }
  }

  mechanicTick() {}

  damageTaken({
    damage,
    attacker,
  }: {
    damage: number;
    attacker: ICharacter | undefined | null;
  }) {
    this.attemptUsePotion();
  }

  death(killer: ICharacter | undefined | null) {
    if (this.npc.takenOverBy) {
      delete this.npc.takenOverBy?.takingOver;
      delete this.npc.takenOverBy;
    }
  }

  private init() {
    const { randomWalkRadius, leashRadius } = this.spawner.walkingAttributes;
    this.randomWalkRadius =
      this.npc.maxWanderRandomlyDistance || randomWalkRadius;
    this.leashRadius = leashRadius;

    this.startLoc = { x: this.npc.x, y: this.npc.y };

    if (this.spawner.hasPaths) {
      this.pickNewPath();
    }

    // this.didNPCHaveRightHandAtSpawn = !!this.npc.items.equipment[ItemSlot.RightHand];

    this.sendSpawnMessage();
  }

  private trySendMessage() {
    this.messageCooldown--;
    if (this.messageCooldown > 0) return;

    const npc = this.npc;
    if (npc.triggers?.combat && npc.combatTicks > 0) {
      const messages = npc.triggers[NPCTriggerType.Combat].messages;
      if (messages.length > 0 && random(1, 5) === 1) {
        const send = sample(messages);

        messageSendLogToRadius(npc, 4, {
          from: npc.name,
          message: send,
        });
        this.messageCooldown = 10;
      }
    }
  }

  private adjustTargetting() {
    if (this.chillTicks > 0) {
      this.chillTicks--;
      return;
    }

    const npc = this.npc;
    const possibleAgro = npc.agro;
    const amINearAPlayer = this.mapState.isThereAnyKnowledgeForXY(npc.x, npc.y);

    // onhit with no agro means they don't care
    if (npc.hostility === Hostility.OnHit && size(possibleAgro) === 0) {
      this.currentTarget = undefined;

      // either you have agro, or you can look for a target
    } else if (amINearAPlayer) {
      const targetsInRange = this.mapState.getPossibleTargetsFor(npc, 4);

      this.highestAgro = maxBy(
        targetsInRange,
        (char: ICharacter) => possibleAgro[char.uuid],
      );
      if (!this.highestAgro) this.highestAgro = sample(targetsInRange);

      this.currentTarget = this.highestAgro;
      if (this.currentTarget) {
        agroAdd(this.npc, this.currentTarget, 1);
      }

      this.attemptToRemoveAgroFromUnseenCreatures(targetsInRange);
    }
  }

  private attemptToRemoveAgroFromUnseenCreatures(
    currentlyVisible: ICharacter[],
  ): void {
    const allAgro = Object.keys(this.npc.agro ?? {});
    const currentlyVisibleUUIDs = currentlyVisible.map((x) => x.uuid);

    const unseenPastAgros = difference(allAgro, currentlyVisibleUUIDs);

    // the count is for ticks out of sight in a row, and ends with the agro
    this.ticksSinceSeen = pick(this.ticksSinceSeen, unseenPastAgros);

    unseenPastAgros.forEach((agro) => {
      this.ticksSinceSeen[agro] ??= 0;
      this.ticksSinceSeen[agro]++;

      if (this.ticksSinceSeen[agro] > 30) {
        delete this.ticksSinceSeen[agro];
        delete this.npc.agro[agro];
      }
    });
  }

  private attemptUsePotion() {
    // this runs after the damage, so the hit may already have killed
    if (isDead(this.npc)) return;

    // 20% chance they'll use a potion
    if (rollInOneHundred(80)) return;

    // npcs will not use a potion if they have > 30% hp
    if (this.npc.hp.current > this.npc.hp.maximum * 0.3) return;

    // no items = no healing
    if (this.npc.items.sack.items.length === 0) return;

    // find a random potion in their sack
    const potion = this.npc.items.sack.items.find(
      (x) => itemPropertyGet(x, 'itemClass') === ItemClass.Bottle,
    );
    if (!potion) return;

    // toss it on the ground
    potion.mods.ounces = 0;
    inventoryRemoveItemsFromSackByUUID(this.npc, [potion.uuid]);
    groundItemAdd(this.npc.map, this.npc.x, this.npc.y, potion);
    this.mapState.triggerGroundUpdateInRadius(this.npc.x, this.npc.y);

    messageSendLogToRadius(this.npc, 4, {
      message: `${this.npc.name} gulped a potion!`,
    });

    // heal the npc
    heal(this.npc, this.npc.hp.maximum * 0.3);
  }

  private attemptMove() {
    const npc = this.npc;

    const moveRate = getStat(npc, Stat.Move);
    let numSteps = random(
      0,
      Math.min(moveRate, this.path ? this.path.length : moveRate),
    );

    // if no target and no path, we only move a max of one space
    if (!this.currentTarget && !this.path) numSteps = Math.min(numSteps, 1);
    if (numSteps < 0) numSteps = 0;

    if (oneInX(100)) {
      this.checkGroundForItems();
    }

    let chosenSkill: SkillCommand | null = null;
    let chosenSkillName = 'UnchosenSkill';

    let isThrowing = false;

    // with no target, only a skill for allies could be used
    const canUseSkill = !!this.currentTarget || this.canBuffAllies();
    const rolledSkills = canUseSkill
      ? shuffle(uniq(rngLootChooseWithReplacement(npc.usableSkills, 3)))
      : [];

    // pick a skill out of the ones we rolled
    rolledSkills.forEach((skill: string) => {
      if (chosenSkill) return;

      // if it's a buff, it works slightly differently
      const skillRef = commandRegistryGet(skill);
      if (skillRef?.targetsFriendly) {
        const newTarget = this.findValidAllyInView(skillRef);
        if (!newTarget) return;

        this.currentTarget = newTarget;
        chosenSkill = skillRef;
        return;
      }

      // try to do stuff
      if (
        this.highestAgro &&
        npcAttackDamageGet(npc, this.highestAgro, skill) === 0 &&
        npcZeroTimesGet(npc, this.highestAgro, skill) >= 5
      ) {
        skill = (npc.usableSkills as any[]).find(
          (s) => s === 'Charge' || s.result === 'Charge',
        )
          ? 'Charge'
          : 'Attack';
      }

      const rightHand = npc.items.equipment[ItemSlot.RightHand];
      if (
        this.highestAgro &&
        skill === 'Attack' &&
        rightHand &&
        itemPropertyGet(rightHand, 'returnsOnThrow')
      ) {
        isThrowing = true;
        skill = 'Throw';
      }

      if (!this.currentTarget) return;

      chosenSkill = this.checkIfCanUseSkillAndUseIt(
        npc,
        skill,
        this.currentTarget,
      );
    });

    const skillChosen: SkillCommand = chosenSkill!;

    if (skillChosen) {
      chosenSkillName = skillChosen.aliases.join(',');
    }

    // cast a buff spell if we have one
    if (skillChosen?.targetsFriendly && this.currentTarget) {
      const skill: SkillCommand = skillChosen;

      logCrashContextEntry(
        npc,
        `${npc.name}:B -> ${chosenSkillName} -> ${this.currentTarget.name}`,
      );
      skill.use(npc, this.currentTarget);

      // move towards target w/ highest agro, or throw at them, or whatever
    } else if (this.highestAgro) {
      if (this.path && !this.pathDisrupted) {
        this.pathDisrupted = { x: npc.x, y: npc.y };
      }

      const skill: SkillCommand = chosenSkill!;

      // use a skill that can hit the target
      if (skill) {
        const opts: PhysicalAttackArgs = {};
        if (isThrowing) opts.throwHand = ItemSlot.RightHand;

        logCrashContextEntry(
          npc,
          `${npc.name}:M -> ${chosenSkillName} -> ${this.highestAgro.name}`,
        );
        skill.use(npc, this.highestAgro, opts);

        // either move towards target
      } else {
        logCrashContextEntry(npc, `${npc.name}:A -> ${this.highestAgro.name}`);
        this.moveTowards(this.highestAgro, moveRate);
      }

      // move along path
    } else if (this.path && this.path.length > 0) {
      let hasMovedAfterPathDisruption = false;

      if (this.pathDisrupted) {
        if (npc.x === this.pathDisrupted.x && npc.y === this.pathDisrupted.y) {
          this.pathDisrupted = null;
        } else {
          const didMoveHappen = movementPathfind(this.game, npc, {
            xDiff: this.pathDisrupted.x - npc.x,
            yDiff: this.pathDisrupted.y - npc.y,
          });

          if (didMoveHappen) hasMovedAfterPathDisruption = true;
        }
      }

      if (!hasMovedAfterPathDisruption && !this.pathDisrupted) {
        const steps: any[] = [];

        for (let i = 0; i < numSteps; i++) {
          const step = this.path.shift();

          if (step) {
            steps.push(step);
          }
        }

        const start = { x: npc.x, y: npc.y };
        const didFinish = movementStepsTake(this.game, npc, steps);
        this.pathBlockedTicks = didFinish ? 0 : this.pathBlockedTicks + 1;

        // blocked steps are tried again, or every later step would be off the route
        if (!didFinish && this.pathBlockedTicks <= PATH_BLOCKED_TICKS_MAX) {
          this.path.unshift(
            ...steps.slice(positionStepsTaken(start, steps, npc)),
          );
        }

        if (this.path.length === 0) {
          this.pickNewPath();
        }
      }
    } else if (this.randomWalkRadius > 0 || this.randomWalkRadius === -1) {
      this.moveRandomly(numSteps);
    }

    // only leash to owner if it can move
    if (npc.owner && (npc.stats[Stat.Move] ?? 0) > 0) {
      const distFrom = distanceFrom(npc, npc.owner);
      if (distFrom > 4) {
        this.relocate(npc.owner.x, npc.owner.y);
      }
    } else {
      // check if should leash
      const startPos = this.startLoc || this.spawner.pos;
      const distFrom = distanceFrom(npc, startPos);

      // if we have no path AND no target and its out of the random walk radius, or we're past the leash radius, we leash
      const canLeash = !this.path && !npc.noLeash;

      if (
        canLeash &&
        ((!this.currentTarget &&
          this.randomWalkRadius >= 0 &&
          distFrom > this.randomWalkRadius) ||
          (this.leashRadius >= 0 && distFrom > this.leashRadius))
      ) {
        if (npc.name === 'Koda') return;

        this.sendLeashMessage();

        // go back to the NPCs original location or spawner if needed
        this.relocate(startPos.x, startPos.y);

        // chasing a player, probably - leash, fix hp, fix agro
        if (distFrom > this.leashRadius + 4) {
          healToFull(npc);
          manaToFull(npc);
          this.resetAgro(true);
        }

        // if we had a path, re-assign a path
        if (this.path && this.path.length > 0) {
          this.pickNewPath();
        }
      }
    }

    const amINearAPlayer = this.mapState.isThereAnyKnowledgeForXY(npc.x, npc.y);
    if (amINearAPlayer) {
      visibilityCalculateFOV(npc);
    }
  }

  private sendSpawnMessage() {
    const spawnTrigger = this.npc.triggers?.[NPCTriggerType.Spawn];
    if (!spawnTrigger) return;

    const { messages, sfx, radius } = spawnTrigger;

    if (!messages || !messages.length) return;

    let chosenSfx!: SoundEffect;
    if (sfx && sfx.maxChance) {
      chosenSfx = rollInOneHundred(sfx.maxChance ?? 1) ? sfx.name : undefined;
    }

    messageSendLogToRadius(this.npc, radius || 6, {
      message: `You hear ${sample(messages)}.`,
      sfx: chosenSfx,
    });
  }

  protected relocate(x: number, y: number) {
    const oldX = this.npc.x;
    const oldY = this.npc.y;
    this.npc.x = x;
    this.npc.y = y;
    this.mapState.moveNPCOrPlayer(this.npc, { oldX, oldY });
  }

  public sendLeashMessage() {
    const leashTrigger = this.npc.triggers?.[NPCTriggerType.Leash];
    if (!leashTrigger) return;

    const { messages, sfx, radius } = leashTrigger;

    if (!messages || !messages.length) return;

    let chosenSfx!: SoundEffect;
    if (sfx && sfx.maxChance) {
      chosenSfx = rollInOneHundred(sfx.maxChance ?? 1) ? sfx.name : undefined;
    }

    messageSendLogToRadius(this.npc, radius || 6, {
      message: `You hear ${sample(messages)}.`,
      sfx: chosenSfx,
    });
  }

  private checkGroundForItems() {
    const npc = this.npc;

    // Check if NPC has a right hand item and no left hand item
    const rightHand = npc.items.equipment[ItemSlot.RightHand];
    const leftHand = npc.items.equipment[ItemSlot.LeftHand];

    // Only proceed if we have a right hand item and no left hand item
    if (!rightHand || leftHand) return;

    // Don't pick up if right hand is two-handed
    const isTwoHanded = itemPropertyGet(rightHand, 'twoHanded');
    if (isTwoHanded) return;

    // Get all items from ground at NPC's position
    const groundItems = groundItemsAtPositionGet(npc.map, npc.x, npc.y);

    if (groundItems.length === 0) return;

    // Look for items that are offhand or shields
    const suitableItem = groundItems
      .filter((f) => {
        const item = f.item;
        const isOwned = itemPropertyGet(item, 'owner');
        return !isOwned;
      })
      .find((groundItem) => {
        const item = groundItem.item;
        const isOffhand = itemPropertyGet(item, 'offhand');

        return isOffhand || isShield(item);
      });

    if (!suitableItem) return;

    // Pick up the item and equip it in left hand
    this.mapState.removeItemFromGround(
      npc.x,
      npc.y,
      itemPropertyGet(suitableItem.item, 'itemClass') as ItemClass,
      suitableItem.item.uuid,
    );

    // a copy, since the rest of the stack stays on the ground as this same object
    equipmentSlotSet(
      npc,
      ItemSlot.LeftHand,
      itemReroll(suitableItem.item, false),
    );

    npc.copyDrops = uniqBy(
      [
        ...(npc.copyDrops ?? []),
        {
          result: 'equipment.leftHand',
          chance: -1,
        },
      ],
      'result',
    );
  }

  // skills can be added to an npc later, so the answer is kept per skill count
  private canBuffAllies(): boolean {
    const skills: Array<Rollable | string> = this.npc.usableSkills;
    if (this.friendlySkills.count === skills.length) {
      return this.friendlySkills.hasAny;
    }

    const hasAny = skills.some(
      (skill) =>
        !!commandRegistryGet(isString(skill) ? skill : skill.result)
          ?.targetsFriendly,
    );
    this.friendlySkills = { count: skills.length, hasAny };
    return hasAny;
  }

  private findValidAllyInView(skillRef: SkillCommand): ICharacter | undefined {
    const allies =
      worldMapStateGetForCharacter(this.npc)?.getAllAlliesInRange(
        this.npc,
        4,
      ) ?? [];
    if (allies.length === 0) return;

    return sample(
      allies.filter((ally: ICharacter) => skillRef.canUse(this.npc, ally)),
    );
  }

  private moveTowards(target: { x: number; y: number }, moveRate: number) {
    const npc = this.npc;
    const oldX = npc.x;
    const oldY = npc.y;

    // one space away = no pathfinding
    if (distanceFrom(target, npc) <= 1) {
      const steps: any[] = [];

      let stepdiffX = clamp(target.x - npc.x, -moveRate, moveRate);
      let stepdiffY = clamp(target.y - npc.y, -moveRate, moveRate);

      for (let curStep = 0; curStep < moveRate; curStep++) {
        const step = { x: 0, y: 0 };

        if (stepdiffX < 0) {
          step.x = -1;
          stepdiffX++;
        } else if (stepdiffX > 0) {
          step.x = 1;
          stepdiffX--;
        }

        if (stepdiffY < 0) {
          step.y = -1;
          stepdiffY++;
        } else if (stepdiffY > 0) {
          step.y = 1;
          stepdiffY--;
        }

        steps[curStep] = step;
      }

      movementStepsTake(this.game, npc, steps, {
        isChasing: true,
      });

      // if we're more than one space away, use normal pathfinding
    } else {
      movementMoveTowards(this.game, npc, target);
    }

    const diffX = npc.x - oldX;
    const diffY = npc.y - oldY;

    return { xChange: diffX, yChange: diffY };
  }

  private checkIfCanUseSkillAndUseIt(
    npc: INPC,
    skillName: string,
    target: ICharacter,
  ) {
    if ((target as INPC).allegiance === Allegiance.NaturalResource) return null;

    const skillRef = commandRegistryGet(skillName);
    if (!skillRef) {
      consoleWarn(`NPC:${npc.name}`, `NPC using unknown skill ${skillName}.`);
      return null;
    }
    if (!skillRef.canUse(npc, target)) return null;

    return skillRef;
  }

  private pickNewPath() {
    this.path = this.spawner
      .getRandomPath()
      .split(' ')
      .map((str) => {
        const [numSteps, directionText] = str.split('-');
        const dir = directionFromText(directionText ?? '') ?? Direction.Center;
        const coord = directionToOffset(dir);
        const ret: any[] = [];
        for (let i = 0; i < +(numSteps ?? 0); i++) {
          ret.push(coord);
        }
        return ret;
      })
      .flat();
  }

  public resetAgro(full = false) {
    this.chillTicks = 3;

    if (full) {
      this.npc.agro = {};
      this.ticksSinceSeen = {};
      return;
    }

    Object.keys(this.npc.agro).forEach((uuid) => (this.npc.agro[uuid] = 1));
  }

  public focusTarget(character: ICharacter): void {
    this.npc.agro[character.uuid] = 10000000;
  }

  protected moveRandomly(numSteps: number) {
    movementMoveRandomly(this.game, this.npc, numSteps);
  }
}
