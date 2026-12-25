import {
  spellCanCast,
  spellCast,
  spellCastVFX,
  spellRefGet,
} from './spellcast';
import { isNumber, uniq } from 'lodash';

import type {
  ICharacter,
  IItemEffect,
  IMacroCommand,
  IMacroCommandArgs,
  IPlayer,
  IPosition,
  IServerGame,
  SoundEffect,
} from '@lotr/interfaces';
import {
  Direction,
  ItemClass,
  ItemSlot,
  MessageType,
  Stat,
} from '@lotr/interfaces';
import {
  directionFromText,
  directionToOffset,
  distanceFrom,
  positionFromText,
} from '@lotr/shared';

import {
  getStat,
  isDead,
  isPlayer,
  manaDamage,
  playerActionQueueClear,
  takeDamage,
  targetCheckForHostility,
  rollTraitValue,
} from '@lotr/characters';
import {
  effectGet,
  itemPropertiesGet,
  itemPropertyGet,
  settingClassConfigGet,
  traitLevel,
  traitLevelValue,
  spellGet,
} from '@lotr/content';
import { getEffect, hasEffect } from '@lotr/effects';
import { consoleWarn } from '@lotr/logger';
import { rollInOneHundred } from '@lotr/rng';
import { worldGetMapAndState, worldNumStepsTo } from '@lotr/world';
import {
  messageSendLogToPlayer,
  messageSendLogToRadius,
  messageSendSimple,
} from '@lotr/messages';
import { worldPartyMembersInRange } from '@lotr/world';
import {
  visibilityIsTargetInViewRange,
  targetGetFirstPossibleInViewRange,
  targetGetPossibleAOE,
} from '@lotr/visibility';

const MAX_DIRECTIONAL_STEPS = 4;

export function spellAoECenterGet(
  caster: ICharacter | undefined,
  primaryTarget: { x: number; y: number; map: string } | null,
): { x: number; y: number; map: string } | undefined {
  const x = primaryTarget?.x ?? caster?.x ?? 0;
  const y = primaryTarget?.y ?? caster?.y ?? 0;
  const map = primaryTarget?.map ?? caster?.map ?? '';

  return x > 0 && y > 0 && map ? { x, y, map } : undefined;
}

export abstract class MacroCommand implements IMacroCommand {
  abstract aliases: string[]; // the aliases representing this command
  canBeInstant = false; // whether the command can happen immediately (ie, UI-related functions)
  canBeFast = false; // whether the command can happen on the 'fast' cycle (used for 'faster' commands outside the round timer)
  isGMCommand = false; // whether or not the command is GM-only
  requiresLearn = false; // whether or not the command must be learned first
  canUseWhileDead = false; // whether or not the command can be used while dead

  constructor(protected game: IServerGame) {}

  protected sendMessage(
    character: ICharacter,
    message: string,
    sfx?: SoundEffect,
  ): void {
    messageSendSimple(character, message, sfx);
  }

  protected sendChatMessage(
    character: ICharacter,
    message: string,
    sfx?: SoundEffect,
  ): void {
    messageSendLogToPlayer(character, { message, sfx }, [
      MessageType.PlayerChat,
    ]);
  }

  protected youDontSeeThatPerson(character: ICharacter, targetArgs: string) {
    messageSendLogToPlayer(character, {
      message: "You don't see that person.",
      setTarget: null,
    });

    // clear the queue of this person if we don't see them
    if (targetArgs) {
      playerActionQueueClear(character as IPlayer, targetArgs);
    }
  }

  execute(executor: IPlayer, args: IMacroCommandArgs): void {} // always used only by people who can execute commands (players)
  use(
    executor: ICharacter | undefined,
    target: ICharacter | undefined,
    args?: any,
    targetsPosition?: { x: number; y: number; map: string },
  ): void {} // used by anyone who has access to the command (players, npcs, environment)

  range(caster?: ICharacter): number {
    return 0;
  }

  // get either the target character or the center for an aoe
  // this function is for players only. NPCs will never run through it.
  getTarget(
    user: ICharacter,
    args: string,
    allowSelf = false,
    allowDirection = false,
  ): ICharacter | { x: number; y: number; map: string } | null {
    let target: ICharacter | undefined;
    args = args.trim();

    const range = this.range(user);

    // try to do directional casting, ie, n w w e
    const splitArgs = args.split(' ').filter(Boolean);

    // players casting on themselves short circuit this way
    if (allowDirection && splitArgs.length === 0) {
      return { map: user.map, x: user.x, y: user.y };
    }

    const tileOffset = allowDirection ? positionFromText(args) : undefined;
    if (tileOffset) return this.getTargetTile(user, tileOffset, range);

    if (allowDirection && (splitArgs.length > 0 || args.length <= 2)) {
      let curX = user.x;
      let curY = user.y;

      const steps = Math.min(range, splitArgs.length, MAX_DIRECTIONAL_STEPS);
      for (let i = 0; i < steps; i++) {
        const direction =
          directionFromText(splitArgs[i] ?? '') ?? Direction.Center;
        if (direction === Direction.Center) break;
        const offset = directionToOffset(direction);

        const map = worldGetMapAndState(user.map)?.map;
        if (!map) continue;

        // if you specify a wall tile, your cast is halted
        if (map.checkIfActualWallAt(curX + offset.x, curY + offset.y)) break;

        curX += offset.x;
        curY += offset.y;
      }

      if (curX !== user.x || curY !== user.y) {
        return { map: user.map, x: curX, y: curY };
      }
    }

    if (args && target !== user) {
      target = targetGetFirstPossibleInViewRange(user, args);
    }

    if (allowSelf && !target) {
      target = user;
    }

    if (!target) {
      this.youDontSeeThatPerson(user, args);
      return null;
    }

    if (distanceFrom(target, user) > range) {
      this.sendMessage(user, 'That target is too far away!');
      return null;
    }

    return target;
  }

  private getTargetTile(
    user: ICharacter,
    offset: IPosition,
    range: number,
  ): { x: number; y: number; map: string } | null {
    const tile = { map: user.map, x: user.x + offset.x, y: user.y + offset.y };
    const distance = distanceFrom(user, tile);

    if (distance > Math.min(range, MAX_DIRECTIONAL_STEPS)) {
      this.sendMessage(user, 'That target is too far away!');
      return null;
    }

    // a straight path as long as the distance means nothing is in the way
    if (worldNumStepsTo(user, tile) !== distance) {
      this.sendMessage(user, "You can't reach that spot.");
      return null;
    }

    return tile;
  }
}

export abstract class SkillCommand extends MacroCommand {
  targetsFriendly = false; // whether or not the command can target friendly creatures (for enemies)

  mpCost(
    caster?: ICharacter,
    targets?: ICharacter[],
    overrideEffect?: Partial<IItemEffect>,
  ) {
    return 0;
  }

  hpCost(caster?: ICharacter) {
    return 0;
  }

  // whether or not we can use the skill
  canUse(user: ICharacter, target: ICharacter): boolean {
    if (user.mp.current < this.mpCost(user)) return false;
    if (user.hp.current < this.hpCost(user)) return false;
    if (distanceFrom(user, target) > this.range(user)) return false;
    return true;
  }

  // try to consume the mp (returning false if we fail)
  tryToConsumeMP(
    user: ICharacter,
    targets?: ICharacter[],
    overrideEffect?: Partial<IItemEffect>,
  ): boolean {
    if (rollTraitValue(user, 'Clearcasting')) return true;

    const mpCost = this.mpCost(user, targets, overrideEffect);

    const extraMsg = settingClassConfigGet<'castResource'>(
      user.baseClass,
      'castResource',
    );

    const usesMana = settingClassConfigGet<'usesMana'>(
      user.baseClass,
      'usesMana',
    );

    if (!usesMana) {
      if (user.hp.current <= mpCost) {
        this.sendMessage(user, `You do not have enough ${extraMsg}!`);
        return false;
      }

      takeDamage(user, mpCost);
    } else if (mpCost > 0) {
      if (user.mp.current < mpCost) {
        this.sendMessage(user, `You do not have enough ${extraMsg}!`);
        return false;
      }

      manaDamage(user, mpCost);
    }

    return true;
  }

  calcPlainAttackRange(attacker: ICharacter, defaultRange = 0): number {
    const rightHand = attacker.items.equipment[ItemSlot.RightHand];
    const leftHand = attacker.items.equipment[ItemSlot.LeftHand];

    if (!rightHand) return 0;

    const { attackRange, twoHanded } = itemPropertiesGet(rightHand, [
      'twoHanded',
      'attackRange',
    ]);

    // if you have a twohanded item and a lefthand, you can't use it
    if (twoHanded && leftHand && !traitLevel(attacker, 'TitanGrip')) {
      return -1;
    }

    let totalAttackRange = attackRange ?? 0;
    if (twoHanded) {
      totalAttackRange = Math.max(
        totalAttackRange,
        traitLevelValue(attacker, 'ExtendedReach'),
      );
    }

    return totalAttackRange || defaultRange;
  }
}

export class SpellCommand extends SkillCommand {
  override aliases: string[] = [];
  override requiresLearn = true;
  isAutomaticSpell = false;
  spellRef = '';
  spellDataRef = '';
  canTargetSelf = false;
  noPlayerArgs = false;

  override mpCost(
    caster?: ICharacter,
    targets: ICharacter[] = [],
    overrideEffect?: Partial<IItemEffect>,
  ) {
    if (overrideEffect) return 0;

    if (!this.spellDataRef && !this.spellRef) return 0;

    const spellData = spellGet(
      this.spellDataRef || this.spellRef,
      `MPC:${caster?.name}`,
    )!;
    if (!spellData) return 0;

    let cost = Math.max(targets.length, 1) * (spellData.mpCost ?? 0);

    // try to do arcane hunger
    if (caster && spellData.spellMeta.doesAttack) {
      const arcaneHunger = getEffect(caster, 'ArcaneHunger');
      if (arcaneHunger) {
        const charges = arcaneHunger.effectInfo.charges ?? 1;
        cost += cost * (charges / 5);
      }
    }

    // try to do wand/totem specialty
    if (caster) {
      const rightHand = caster.items.equipment[ItemSlot.RightHand];

      if (rightHand) {
        const itemClass = itemPropertyGet(rightHand, 'itemClass');

        if (itemClass === ItemClass.Wand) {
          cost *= Math.max(0, 1 - traitLevelValue(caster, 'WandSpecialty'));
        }

        if (itemClass === ItemClass.Totem) {
          cost *= Math.max(0, 1 - traitLevelValue(caster, 'TotemSpecialty'));
        }
      }
    }

    return Math.floor(cost);
  }

  override range(char: ICharacter): number {
    return 5;
  }

  override canUse(char: ICharacter, target: ICharacter) {
    let isBlockedByEffect = false;

    if (this.isAutomaticSpell && this.spellRef) {
      const spellData = spellGet(this.spellRef, `CU:${char.name}`)!;
      const effectName = spellData.spellMeta.linkedEffectName;

      if (effectName) {
        const effectData = effectGet(effectName, `CU:${char?.name}`)!;
        const recentlyEffect = effectData.effectMeta.recentlyRef;

        isBlockedByEffect =
          hasEffect(target, effectName) ||
          !!(recentlyEffect && hasEffect(target, recentlyEffect));
      }
    }

    return (
      super.canUse(char, target) &&
      this.canCastSpell(char, target) &&
      !isBlockedByEffect
    );
  }

  // called when a player casts a spell at something
  protected castSpell(
    caster: ICharacter | undefined,
    args: Partial<IMacroCommandArgs>,
  ): string | boolean {
    // if the spell is party-based, target the whole party
    let targets: ICharacter[] = [];
    let primaryTarget:
      | { x: number; y: number; map: string }
      | ICharacter
      | null = args.primaryTarget ?? null;

    const spellData = spellGet(
      this.spellDataRef || this.spellRef,
      `CS:${caster?.name}`,
    )!;

    if (!spellData) {
      consoleWarn('SpellCommand', `No spellData found for ${this.spellRef}.`);
      return false;
    }

    // if we're not a party target spell AND we're cast by a player, we look for a primary target (location or character)
    if (
      !args.primaryTarget &&
      caster &&
      isPlayer(caster) &&
      !spellData.spellMeta.targetsParty &&
      (args?.stringArgs || spellData.spellMeta.allowDirectional)
    ) {
      primaryTarget = this.getTarget(
        caster,
        (args?.stringArgs ?? '').trim(),
        this.canTargetSelf,
        spellData.spellMeta.allowDirectional,
      );
      if (!primaryTarget) return false;

      if ((primaryTarget as ICharacter)?.name) {
        targets = [primaryTarget as ICharacter];
      }
    }

    const aoeCenter = spellData.spellMeta.aoe
      ? spellAoECenterGet(caster, primaryTarget)
      : undefined;

    if (aoeCenter) {
      spellCastVFX(
        this.spellRef,
        caster,
        aoeCenter.x,
        aoeCenter.y,
        aoeCenter.map,
      );
    }

    // send a message to the caster if they're not the target
    const { targetsCaster, casterMessage, casterSfx } = spellData.spellMeta;
    if (
      (targetsCaster || caster !== primaryTarget) &&
      caster &&
      casterMessage
    ) {
      messageSendLogToPlayer(caster, {
        message: casterMessage,
        sfx: casterSfx as SoundEffect,
      });
    }

    // if we have a primary target and we have an aoe spell
    if (primaryTarget && spellData.spellMeta.aoe) {
      // attempt to boost the range of the spell
      let rangeBoost = 0;
      if (caster && spellData.spellMeta.aoeRangeTrait) {
        rangeBoost = traitLevelValue(caster, spellData.spellMeta.aoeRangeTrait);
      }

      targets = targetGetPossibleAOE(
        caster,
        primaryTarget,
        (spellData.spellMeta.range ?? 0) + rangeBoost,
      );
    }

    // if we target the party we do it all differently
    if (caster && spellData.spellMeta.targetsParty) {
      targets = worldPartyMembersInRange(caster as IPlayer);
      targets.push(caster);
    }

    if (caster && spellData.spellMeta.targetsCaster) {
      targets.push(caster);
    }

    // you can only target someone once with a spell
    targets = uniq(targets);

    // a target that is skipped must not be the one that pays for the cast
    let castCount = 0;

    // hit each of the targets
    const didHit = targets.map((target) => {
      if (!target) {
        return this.youDontSeeThatPerson(
          caster as IPlayer,
          args?.stringArgs ?? '',
        );
      }

      if (!this.canCastSpell(caster, target)) return;

      args.targetNumber = castCount++;

      return this.castSpellAt(caster, target, args);
    });

    if (didHit.some((hit) => !hit)) return false;

    if (aoeCenter && spellRefGet(this.spellRef)?.castsAtGround) {
      // the first target already paid the mana cost
      if (castCount > 0) args.targetNumber = castCount;

      return this.castSpellAt(caster, undefined, args, aoeCenter);
    }

    return true;
  }

  // whether or not the spell can be cast - simple check that gets rolled into canUse
  protected canCastSpell(
    caster: ICharacter | undefined,
    target: ICharacter,
  ): boolean {
    if (!this.canTargetSelf && target === caster) return false;
    if (!this.spellDataRef && !this.spellRef) return false;

    // if they're hostile - no buffing
    const spellData = spellGet(this.spellRef, `CCS:${caster?.name}`)!;
    if (!spellData) return false;

    const { noHostileTarget } = spellData.spellMeta;
    const areBothPlayers = caster && isPlayer(caster) && isPlayer(target);
    if (
      caster &&
      noHostileTarget &&
      !areBothPlayers &&
      targetCheckForHostility(caster, target)
    ) {
      return false;
    }

    return true;
  }

  // cast the spell at the target - caster optional
  protected castSpellAt(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    args?: Partial<IMacroCommandArgs>,
    targetsPosition?: { x: number; y: number; map: string },
  ): boolean {
    const spellData = spellGet(this.spellRef, `CSA:${caster?.name}`)!;
    if (!spellData) {
      consoleWarn('SpellCommand', `No spellData found for ${this.spellRef}.`);

      if (caster) {
        messageSendSimple(
          caster,
          `Could not cast ${this.spellRef} - no data was found.`,
        );
      }

      return false;
    }

    // checked before the channel and the mp cost, which a cast on cooldown would waste
    const isCast =
      args?.overrideEffect?.chance === undefined && !args?.targetNumber;
    if (caster && isCast && !spellCanCast(caster, this.spellRef)) {
      messageSendSimple(caster, 'That spell is still cooling down!');
      return false;
    }

    const doSpellCast = (): boolean => {
      // if there's no target, we bail
      if (!targetsPosition && (!target || isDead(target))) {
        this.youDontSeeThatPerson(caster as IPlayer, args?.stringArgs ?? '');
        return false;
      }

      // if we have a caster, they are no longer channeling, and we need to take their mp
      if (caster) {
        if (
          caster !== target &&
          target &&
          !isNumber(args?.targetNumber) &&
          !visibilityIsTargetInViewRange(caster, target)
        ) {
          this.youDontSeeThatPerson(caster as IPlayer, args?.stringArgs ?? '');
          return false;
        }

        const castTargets = target ? [target] : [];
        const mpBefore = caster.mp.current;

        if (
          (spellData.spellMeta.aoe || target?.name) &&
          !args?.targetNumber &&
          !this.tryToConsumeMP(caster, castTargets, args?.overrideEffect)
        ) {
          return false;
        }

        // a spell that refunds itself gives back what this cast took, which traits and items can lower
        if (args) args.mpSpent = mpBefore - caster.mp.current;
      }

      // try to reflect the spell if possible
      let hitTarget = target;
      if (
        caster &&
        target &&
        target !== caster &&
        isPlayer(target) &&
        !spellData.spellMeta.noReflect &&
        rollInOneHundred(getStat(target, Stat.SpellReflectChance))
      ) {
        hitTarget = caster;
      }

      spellCast(
        this.game,
        this.spellRef,
        caster,
        hitTarget,
        args?.overrideEffect,
        args?.callbacks,
        args,
        targetsPosition,
      );

      return true;
    };

    if (caster && spellData.castTime) {
      messageSendLogToRadius(caster, 4, {
        message: `**${caster.name}** begins channeling ${spellData.spellName || 'a spell'}...`,
      });
      // a function can't be patched to the client, so the callback is kept out of the diff
      caster.spellChannel = Object.defineProperty(
        { ticks: spellData.castTime },
        'callback',
        { value: doSpellCast },
      ) as ICharacter['spellChannel'];
      return true;
    }

    return doSpellCast();
  }

  // default execute, primarily used by players
  override execute(
    player: IPlayer,
    args: IMacroCommandArgs,
  ): string | boolean | void {
    if (!args.stringArgs && this.canTargetSelf && !this.noPlayerArgs) {
      args.stringArgs = player.uuid;
    }

    return this.castSpell(player, args);
  }

  // default use, primarily used by npcs
  override use(
    char: ICharacter | undefined,
    target: ICharacter | undefined,
    args?: any,
    targetsPosition?: { x: number; y: number; map: string },
  ) {
    // aoe spells are handled differently
    const spellData = spellGet(
      this.spellDataRef || this.spellRef,
      `USE:${char?.name}`,
    )!;

    if (spellData.spellMeta.aoe) {
      this.castSpell(char, {
        primaryTarget: targetsPosition ?? target,
        ...(args || {}),
      });
      return;
    }

    this.castSpellAt(char, target, args, targetsPosition);
  }
}
