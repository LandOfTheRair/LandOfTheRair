import { isArray, isString, merge } from 'lodash';
import uuid from 'uuid/v4';

import { characterStatTotalsCalculate, rollTraitValue } from '@lotr/characters';
import { effectGet } from '@lotr/content';
import { formatEffectMessage, getEffect, hasEffect } from '@lotr/effects';
import type {
  DamageArgs,
  DeepPartial,
  ICharacter,
  IStatusEffect,
  IEffectContainer,
  IStatusEffectData,
} from '@lotr/interfaces';
import { Allegiance } from '@lotr/interfaces';
import { characterLocation, consoleError } from '@lotr/logger';
import { messageSendLogToPlayer } from '@lotr/messages';
import { effectRefGet } from './registry';

type EffectListType = keyof Omit<IEffectContainer, '_hash'>;

function effectMessageFormat(
  message: string,
  refs: Record<string, string>,
): string {
  Object.keys(refs).forEach((ref) => {
    message = message.split(`%${ref}`).join(refs[ref]);
  });

  return message;
}

// get a ref to an effect
export function effectNameFormat(
  target: ICharacter,
  effect: IStatusEffect,
): string {
  const effectRef = effectRefGet(effect.effectRef ?? effect.effectName);
  return effectRef!.formatEffectName(target, effect);
}

// called when an effect is ticked
export function effectRefTick(
  effectName: string,
  character: ICharacter,
  effect: IStatusEffect,
) {
  const effectRef = effectRefGet(effect.effectRef || effectName);
  if (effectRef) {
    effectRef.tick(character, effect);
  }
}

// called when an effect is expired (duration = 0)
export function effectRefExpire(
  effectName: string,
  character: ICharacter,
  effect: IStatusEffect,
) {
  const effectRef = effectRefGet(effect.effectRef || effectName);
  if (effectRef) {
    effectRef.expire(character, effect);
  }
}

// called when an effect is applied
export function effectRefApply(
  effectName: string,
  character: ICharacter,
  effect: IStatusEffect,
) {
  const effectRef = effectRefGet(effect.effectRef || effectName);
  if (effectRef) {
    effectRef.apply(character, effect);
  }

  const effectData = effectGet(
    effect.effectRef || effectName,
    `EA:${character.name}`,
  )!;

  // send the apply message to the target
  const applyMessage = effectMessageFormat(
    effectData.effectMeta.applyMessage || '',
    { target: character.name },
  );
  if (applyMessage && !effect.effectInfo.disableMessages) {
    messageSendLogToPlayer(character, {
      message: applyMessage,
      sfx: effectData.effectMeta.applySfx,
    });
  }
}

// called when an effect is unapply
export function effectRefUnapply(
  effectName: string,
  character: ICharacter,
  effect: IStatusEffect,
) {
  const effectRef = effectRefGet(effect.effectRef || effectName);
  if (effectRef) {
    effectRef.unapply(character, effect);
  }

  const effectData = effectGet(
    effect.effectRef || effectName,
    `EU:${character.name}`,
  )!;

  // send the unapply message to the target
  const unapplyMessage = effectMessageFormat(
    effectData.effectMeta.unapplyMessage || '',
    { target: character.name },
  );
  if (unapplyMessage && !effect.effectInfo.disableMessages) {
    messageSendLogToPlayer(character, {
      message: unapplyMessage,
    });
  }
}

// do whatever the effect does by ticking it
export function effectTickSingle(
  character: ICharacter,
  effect: IStatusEffect,
): void {
  const effectData = effectGet(
    effect.effectRef || effect.effectName,
    `TE:${character.name}`,
  )!;
  if (!effectData || !effectData.effectMeta.effectRef) return;

  effectRefTick(effect.effectName, character, effect);
}

// check for similar effects based on a query (such as for stances and imbues)
export function effectHasSimilar(
  char: ICharacter,
  query: string,
  except?: string,
): boolean {
  return Object.keys(char.effects._hash).some(
    (effectName) =>
      effectName.includes(query) ||
      char.effects._hash[effectName]?.effectInfo?.unique === query ||
      (except ? effectName === except : false),
  );
}

// remove a stale or removed effect
export function effectRemove(
  character: ICharacter,
  effect: IStatusEffect,
  shouldExpire = false,
): void {
  const effectData = effectGet(
    effect.effectRef || effect.effectName,
    `RE:${character.name}`,
  )!;
  if (!effectData) {
    consoleError(
      'EffectHelper',
      new Error(
        `Effect ${JSON.stringify(effect)} cannot be removed as no data could be found.`,
      ),
      `${character.name} @ ${characterLocation(character)}`,
    );
    return;
  }

  const { type } = effectData.effect as { type: EffectListType };
  const { recentlyRef } = effectData.effectMeta;

  character.effects[type] = character.effects[type].filter(
    (e) => e.uuid !== effect.uuid,
  );

  // in case you have multiples of a spell cast on you
  if (
    !character.effects[type].find((x) => x.effectName === effect.effectName)
  ) {
    delete character.effects._hash[effect.effectName];
  }

  // recalculate stats when removed, before calling unapply or destroy
  characterStatTotalsCalculate(character);

  effectRefUnapply(effect.effectName, character, effect);

  if (shouldExpire) {
    effectRefExpire(effect.effectName, character, effect);
  }

  // if this spell has a recently associated with it, we apply it now
  if (
    recentlyRef &&
    !effect.effectInfo.disableRecently &&
    effect.endsAt !== -1
  ) {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    effectAdd(character, '', recentlyRef);
  }
}

// remove similar effects based on a query (such as for stances and imbues)
export function effectRemoveSimilar(
  char: ICharacter,
  query: string,
  except: string,
  cancelPerms = false,
  force = false,
): void {
  Object.keys(char.effects._hash).forEach((effectName) => {
    if (
      char.effects._hash[effectName]?.effectInfo?.unique === query &&
      effectName !== except
    ) {
      effectRemove(char, char.effects._hash[effectName]);
      return;
    }

    if (
      effectName === except ||
      !effectName.includes(query) ||
      (!cancelPerms && char.effects._hash[effectName]!.endsAt === -1) ||
      force
    ) {
      return;
    }

    effectRemove(char, char.effects._hash[effectName]!);
  });
}

// called when an effect is created
export function effectRefCreate(
  effectName: string,
  character: ICharacter,
  effect: IStatusEffect,
) {
  const effectRef = effectRefGet(effect.effectRef || effectName);

  if (isString(effect.effectInfo.unique)) {
    // effects like imbue that can be applied multiple separate times if some of them are equipped
    if (effect.effectInfo.canOverlapUniqueIfEquipped) {
      effectRemoveSimilar(
        character,
        effect.effectInfo.unique as string,
        effectName,
        false,
        !effect.effectInfo.canOverlapUniqueIfEquipped,
      );

      // other effects, like stances
    } else {
      effectRemoveSimilar(
        character,
        effect.effectInfo.unique as string,
        effectName,
        true,
      );
    }
  }

  if (effectRef) {
    effectRef.create(character, effect);
  }

  const effectData = effectGet(
    effect.effectRef || effectName,
    `EC:${character.name}`,
  )!;

  // send the cast message to the caster
  const createMessage = effectMessageFormat(
    effectData.effectMeta.castMessage || '',
    { target: character.name },
  );
  if (
    character.uuid !== effect.sourceUUID &&
    effect.sourceUUID &&
    createMessage &&
    !effect.effectInfo.disableMessages
  ) {
    messageSendLogToPlayer(effect.sourceUUID, {
      message: createMessage,
      sfx: effectData.effectMeta.castSfx,
    });
  }
}

// add a new effect
export function effectAdd(
  character: ICharacter,
  source: string | { name: string; uuid: string },
  effectName: string,
  modifyEffectInfo: DeepPartial<IStatusEffectData> = {},
  recalculateStats = true,
): void {
  if (
    character.allegiance === Allegiance.NaturalResource &&
    effectName !== 'Attribute'
  ) {
    return;
  }

  if (!effectName) {
    consoleError(
      'EffectHelper:AddEffect',
      new Error('Attempting to create an undefined effect'),
      `${character.name} @ ${characterLocation(character)}`,
    );
    return;
  }

  const rawEffectData = effectGet(effectName, `AE:${character.name}`)!;
  if (!rawEffectData) {
    consoleError(
      'EffectHelper:AddEffect',
      new Error(`Could not find an effect ${effectName}.`),
      `${character.name} @ ${characterLocation(character)}`,
    );
    return;
  }

  const effectData: IStatusEffectData = merge(
    {},
    rawEffectData,
    modifyEffectInfo,
  );
  const { type, extra, duration } = effectData.effect;
  const { recentlyRef, noStack } = effectData.effectMeta;

  const isCurse = effectName.includes('Curse');

  if (type === 'debuff' && !isCurse) {
    const serenityBuff = getEffect(character, 'Serenity');
    if (serenityBuff) {
      messageSendLogToPlayer(character, {
        message: 'Your serenity protects you!',
      });
      serenityBuff.effectInfo.charges =
        (serenityBuff.effectInfo.charges || 0) - 1;
      if (serenityBuff.effectInfo.charges <= 0) {
        effectRemove(character, serenityBuff);
      }
      return;
    }
  }

  if (type === 'debuff' && isCurse) {
    const canIgnore = rollTraitValue(character, 'Cursewarden');
    if (canIgnore) {
      messageSendLogToPlayer(character, {
        message: 'You ward off a curse!',
      });
      return;
    }
  }

  // if the effect can't stack we won't let it (prevents things like chain stun)
  if (noStack && hasEffect(character, effectName)) {
    return;
  }

  // if this effect has a recently associated with it, we do not apply if they have that
  if (recentlyRef && hasEffect(character, recentlyRef)) {
    return;
  }

  const effect: IStatusEffect = {
    uuid: uuid(),
    tooltip: formatEffectMessage(
      effectData.tooltip.desc ?? 'No info.',
      effectData,
    ),
    effectName,
    endsAt: duration === -1 ? -1 : Date.now() + 1000 * duration,
    effectInfo: extra || {},
    effectRef: effectData.effectMeta.effectRef || '',
    sourceName: '',
  };

  if (effectData.tooltip.name) {
    effect.effectInfo.tooltipName = effectData.tooltip.name;
  }

  if (effectData.effectMeta?.effectRef) {
    effect.effectName = effectNameFormat(character, effect);
  }

  // environments doing damage or effects would get this
  if (isString(source)) {
    effect.sourceName = source as string;

    // but most of the time a friendly monster will be afflicting us with something
  } else {
    effect.sourceName = (source as ICharacter).name;
    effect.sourceUUID = (source as ICharacter).uuid;
  }

  if (type !== 'useonly') {
    // a permanent effect, such as one worn equipment grants, is never overwritten, whoever casts
    const hasPermanent = character.effects[type].some(
      (e) =>
        e.effectName === effect.effectName &&
        e.endsAt === -1 &&
        !e.effectInfo.charges,
    );
    if (hasPermanent) return;

    character.effects[type] = character.effects[type].filter(
      (e) => e.effectName !== effect.effectName,
    );

    character.effects._hash = character.effects._hash || {};
    character.effects._hash[effect.effectName] = effect;
    character.effects[type].push(effect);
  }

  // any stat changes must be added in effectCreate to be counted immediately
  effectRefCreate(effectName, character, effect);
  if (recalculateStats) {
    characterStatTotalsCalculate(character);
  }

  // effect apply hook is for after create
  effectRefApply(effectName, character, effect);

  const defaultTooltip = formatEffectMessage(
    effectData.tooltip?.desc ?? '',
    effectData,
  );
  if (defaultTooltip) {
    effect.tooltip = defaultTooltip;
  }
}

// remove a stale or removed effect
export function effectRemoveByName(
  character: ICharacter,
  effectName: string,
): void {
  const effectData = effectGet(effectName, `REBN:${character.name}`)!;
  if (!effectData) {
    consoleError(
      'EffectHelper',
      new Error(
        `Effect ${effectName} cannot be removed as no data could be found.`,
      ),
      `${character.name} @ ${characterLocation(character)}`,
    );
    return;
  }

  const { type } = effectData.effect as { type: EffectListType };

  const foundEffect = character.effects[type].find(
    (x) => x.effectName === effectName,
  );
  if (!foundEffect) return;

  effectRemove(character, foundEffect);
}

export function effectRemoveManually(
  character: ICharacter,
  effectNameOrUUID: string,
  force = false,
): void {
  let effect!: IStatusEffect;

  Object.values(character.effects).forEach((effectContainer) => {
    if (!isArray(effectContainer)) return;

    effectContainer.forEach((checkEffect: IStatusEffect) => {
      if (effect) return;
      if (
        checkEffect.effectName !== effectNameOrUUID &&
        checkEffect.uuid !== effectNameOrUUID
      ) {
        return;
      }
      if (!force && checkEffect.endsAt === -1) return;

      effect = checkEffect;
    });
  });

  if (!effect) return;

  const meta = effectGet(
    effect.effectRef || effect.effectName,
    `REM:${character.name}`,
  )!;
  if (!meta || !meta.effect.extra.canRemove) return;

  effectRemove(character, effect);
}

// check to see if any effects have expired
export function effectsTick(character: ICharacter): void {
  const now = Date.now();

  (Object.keys(character.effects) as EffectListType[]).forEach((type) => {
    const effectContainer = character.effects[type];
    if (!isArray(effectContainer)) return;

    effectContainer.forEach((effect) => {
      // a tick can kill the character, which clears effects this loop has not reached yet
      const current = character.effects[type];
      if (current !== effectContainer && !current.includes(effect)) return;

      effectTickSingle(character, effect);
      if (effect.endsAt > now || effect.endsAt === -1) return;

      effectRemove(character, effect, true);
    });
  });
}

// remove all effects
export function effectsClearForDeath(character: ICharacter): void {
  Object.values(character.effects).forEach((effectContainer) => {
    if (!isArray(effectContainer)) return;

    effectContainer.forEach((effect) => {
      const meta = effectGet(
        effect.effectRef || effect.effectName,
        `CEFD:${character.name}`,
      )!;
      if (meta.effect.extra.persistThroughDeath) return;

      effectRemove(character, effect);
    });
  });
}

// modify incoming damage based on incoming effects
export function effectsModifyIncomingDamage(
  char: ICharacter,
  attacker: ICharacter | undefined,
  damageArgs: DamageArgs,
): number {
  let currentDamage = Math.floor(damageArgs.damage);

  Object.values(char.effects._hash).forEach((eff) => {
    const ref = effectRefGet(eff.effectRef || eff.effectName);
    if (!ref) return;

    if (ref.incoming) {
      currentDamage = Math.floor(
        ref.incoming(eff, char, attacker, damageArgs, currentDamage),
      );
    }
  });

  return currentDamage;
}

// handle outgoing effects (damage bonuses, etc) effects
export function effectsHandleOutgoing(
  char: ICharacter,
  attacker: ICharacter,
  damageArgs: DamageArgs,
): void {
  Object.values(char.effects._hash).forEach((eff) => {
    const ref = effectRefGet(eff.effectRef || eff.effectName);

    ref?.outgoing?.(eff, char, attacker, damageArgs);
  });
}
