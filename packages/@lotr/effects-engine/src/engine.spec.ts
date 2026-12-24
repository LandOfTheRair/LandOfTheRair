import type { ICharacter, IEffectRef, IStatusEffect } from '@lotr/interfaces';
import { Allegiance } from '@lotr/interfaces';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  data: {} as Record<string, any>,
  log: [] as string[],
  messages: [] as { to: unknown; message: string; sfx?: string }[],
  errors: [] as string[],
  cursewarden: false,
  uuids: 0,
}));

vi.mock('uuid/v4', () => ({ default: () => `uuid${state.uuids++}` }));
vi.mock('@lotr/content', () => ({
  effectGet: (name: string) => state.data[name],
  itemPropertyGet: () => undefined,
}));
vi.mock('@lotr/characters', () => ({
  characterStatTotalsCalculate: () => state.log.push('recalc'),
  rollTraitValue: () => state.cursewarden,
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (
    to: unknown,
    { message, sfx }: { message: string; sfx?: string },
  ) => state.messages.push(sfx ? { to, message, sfx } : { to, message }),
}));
vi.mock('@lotr/logger', () => ({
  characterLocation: () => 'map:0,0',
  consoleError: (tag: string, err: Error) =>
    state.errors.push(`${tag}: ${err.message}`),
}));

import {
  effectAdd,
  effectHasSimilar,
  effectRemove,
  effectRemoveByName,
  effectRemoveManually,
  effectRemoveSimilar,
  effectsClearForDeath,
  effectsHandleOutgoing,
  effectsModifyIncomingDamage,
  effectsTick,
} from './engine';
import { effectRefGet, effectRefRegister } from './registry';

const NOW = 1_000_000;

const data = (
  type: string,
  {
    duration = 10,
    extra = {},
    meta = {},
    tooltip = {},
  }: {
    duration?: number;
    extra?: object;
    meta?: object;
    tooltip?: object;
  } = {},
) => ({
  effect: { type, duration, extra: { potency: 4, ...extra } },
  effectMeta: { ...meta },
  tooltip: { desc: 'Power %potency', ...tooltip },
});

const character = (extra: object = {}) =>
  ({
    uuid: 'me',
    name: 'Me',
    allegiance: Allegiance.None,
    effects: { buff: [], debuff: [], outgoing: [], incoming: [], _hash: {} },
    ...extra,
  }) as unknown as ICharacter;

const ref = (name: string, extra: Partial<IEffectRef> = {}): IEffectRef => ({
  formatEffectName: (_, effect) => effect.effectName,
  create: () => state.log.push(`create:${name}`),
  apply: () => state.log.push(`apply:${name}`),
  tick: () => state.log.push(`tick:${name}`),
  unapply: () => state.log.push(`unapply:${name}`),
  expire: () => state.log.push(`expire:${name}`),
  recast: () => {},
  downcast: () => {},
  ...extra,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  state.data = {};
  state.log = [];
  state.messages = [];
  state.errors = [];
  state.cursewarden = false;
  state.uuids = 0;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('effect registry', () => {
  it('stores refs by name', () => {
    const r = ref('X');
    effectRefRegister('X', r);
    expect(effectRefGet('X')).toBe(r);
    expect(effectRefGet('Nope')).toBeUndefined();
  });
});

describe('effectAdd', () => {
  it('lets buffs through serenity and tracks spent charges', () => {
    state.data.Poison = data('debuff');
    state.data.Serenity = data('buff');
    state.data.Glow = data('buff');
    const me = character();
    effectAdd(me, '', 'Serenity');
    effectAdd(me, '', 'Glow');
    expect(me.effects.buff.map((e) => e.effectName)).toEqual([
      'Serenity',
      'Glow',
    ]);
    const serenity = me.effects._hash.Serenity!;
    effectAdd(me, '', 'Poison');
    expect(serenity.effectInfo.charges).toBe(-1);
  });

  it('rebuilds the tooltip after the effect is created', () => {
    state.data.Grow = data('buff', { meta: { effectRef: 'Grow' } });
    effectRefRegister(
      'Grow',
      ref('Grow', {
        create: (_, effect) => {
          effect.effectInfo.potency = 20;
          effect.tooltip = 'temp';
        },
      }),
    );
    const me = character();
    effectAdd(me, '', 'Grow');
    expect(me.effects.buff[0]!.tooltip).toBe('Power 20');
  });

  it('keeps or cancels permanent look-alikes depending on unique overlap', () => {
    state.data.OldImbue = data('buff', { duration: -1 });
    state.data.TempImbue = data('buff');
    state.data.IceImbue = data('buff', {
      extra: { unique: 'Imbue', canOverlapUniqueIfEquipped: true },
    });
    state.data.WindImbue = data('buff', { extra: { unique: 'Imbue' } });
    const me = character();
    effectAdd(me, '', 'OldImbue');
    effectAdd(me, '', 'TempImbue');
    effectAdd(me, '', 'IceImbue');
    expect(Object.keys(me.effects._hash)).toEqual(['OldImbue', 'IceImbue']);
    effectAdd(me, '', 'WindImbue');
    expect(Object.keys(me.effects._hash)).toEqual(['WindImbue']);
  });

  beforeEach(() => {
    state.data.Might = data('buff', {
      extra: { charges: 0 },
      meta: { effectRef: 'Might' },
      tooltip: { name: 'Mighty' },
    });
    effectRefRegister('Might', ref('Might'));
  });

  it('adds a buff, then creates, recalculates and applies it', () => {
    const me = character();
    effectAdd(me, 'trap', 'Might', { effect: { extra: { potency: 8 } } });

    const added = me.effects.buff[0]!;
    expect(added).toEqual({
      uuid: 'uuid0',
      tooltip: 'Power 8',
      effectName: 'Might',
      endsAt: NOW + 10_000,
      effectInfo: { potency: 8, charges: 0, tooltipName: 'Mighty' },
      effectRef: 'Might',
      sourceName: 'trap',
    });
    expect(me.effects._hash.Might).toBe(added);
    expect(state.log).toEqual(['create:Might', 'recalc', 'apply:Might']);
    expect(state.data.Might.effect.extra.potency).toBe(4);
  });

  it('records a character source and skips recalculating when asked', () => {
    const me = character();
    effectAdd(me, { name: 'Bob', uuid: 'bob' }, 'Might', {}, false);
    expect(me.effects.buff[0]).toMatchObject({
      sourceName: 'Bob',
      sourceUUID: 'bob',
    });
    expect(state.log).toEqual(['create:Might', 'apply:Might']);
  });

  it('uses the ref to name the effect and keeps permanent effects forever', () => {
    effectRefRegister(
      'Might',
      ref('Might', { formatEffectName: () => 'Might II' }),
    );
    const me = character();
    effectAdd(me, '', 'Might', { effect: { duration: -1 } });
    expect(me.effects.buff[0]).toMatchObject({
      effectName: 'Might II',
      endsAt: -1,
    });
    expect(me.effects._hash['Might II']).toBeDefined();
  });

  it('does not rename effects without a ref', () => {
    state.data.Plain = data('buff', { tooltip: { desc: undefined } });
    const me = character();
    effectAdd(me, '', 'Plain');
    expect(me.effects.buff[0]).toMatchObject({
      effectName: 'Plain',
      effectRef: '',
      tooltip: 'No info.',
    });
    expect(state.log).toEqual(['recalc']);
  });

  it('ignores natural resources unless it is an attribute', () => {
    state.data.Attribute = data('buff');
    const tree = character({ allegiance: Allegiance.NaturalResource });
    effectAdd(tree, '', 'Might');
    expect(tree.effects.buff).toEqual([]);
    effectAdd(tree, '', 'Attribute');
    expect(tree.effects.buff).toHaveLength(1);
  });

  it('logs missing and unknown effects', () => {
    const me = character();
    effectAdd(me, '', '');
    effectAdd(me, '', 'Nope');
    expect(state.errors).toEqual([
      'EffectHelper:AddEffect: Attempting to create an undefined effect',
      'EffectHelper:AddEffect: Could not find an effect Nope.',
    ]);
    expect(state.log).toEqual([]);
  });

  it('lets serenity absorb non-curse debuffs until its charges run out', () => {
    state.data.Poison = data('debuff');
    state.data.Serenity = data('buff');
    const me = character();
    effectAdd(me, '', 'Serenity', { effect: { extra: { charges: 2 } } });
    effectAdd(me, '', 'Poison');
    expect(me.effects._hash.Serenity!.effectInfo.charges).toBe(1);
    expect(me.effects.debuff).toEqual([]);
    effectAdd(me, '', 'Poison');
    expect(me.effects._hash.Serenity).toBeUndefined();
    expect(me.effects.debuff).toEqual([]);
    expect(state.messages.map((m) => m.message)).toEqual([
      'Your serenity protects you!',
      'Your serenity protects you!',
    ]);
    effectAdd(me, '', 'Poison');
    expect(me.effects.debuff).toHaveLength(1);
  });

  it('treats missing serenity charges as zero', () => {
    state.data.Poison = data('debuff');
    state.data.Serenity = data('buff');
    const me = character();
    effectAdd(me, '', 'Serenity');
    effectAdd(me, '', 'Poison');
    expect(me.effects._hash.Serenity).toBeUndefined();
  });

  it('lets cursewarden ward off curses, which serenity ignores', () => {
    state.data.DarkCurse = data('debuff');
    state.data.Serenity = data('buff');
    const me = character();
    effectAdd(me, '', 'Serenity', { effect: { extra: { charges: 2 } } });
    state.cursewarden = true;
    effectAdd(me, '', 'DarkCurse');
    expect(me.effects.debuff).toEqual([]);
    expect(state.messages).toEqual([
      { to: me, message: 'You ward off a curse!' },
    ]);
    state.cursewarden = false;
    effectAdd(me, '', 'DarkCurse');
    expect(me.effects.debuff).toHaveLength(1);
    expect(me.effects._hash.Serenity!.effectInfo.charges).toBe(2);
  });

  it('only rolls cursewarden for debuffs', () => {
    state.data.BlessedCurse = data('buff');
    state.cursewarden = true;
    const me = character();
    effectAdd(me, '', 'BlessedCurse');
    expect(me.effects.buff).toHaveLength(1);
  });

  it('respects noStack and recently effects', () => {
    state.data.Stun = data('debuff', { meta: { noStack: true } });
    state.data.Hymn = data('buff', { meta: { recentlyRef: 'RecentlyHymn' } });
    state.data.RecentlyHymn = data('debuff');
    const me = character();
    effectAdd(me, 'a', 'Stun');
    effectAdd(me, 'b', 'Stun');
    expect(me.effects.debuff.map((e) => e.sourceName)).toEqual(['a']);

    effectAdd(me, '', 'RecentlyHymn');
    effectAdd(me, '', 'Hymn');
    expect(me.effects.buff).toEqual([]);
  });

  it('replaces an earlier copy unless it is permanent without charges', () => {
    const me = character();
    effectAdd(me, { name: 'A', uuid: 'a' }, 'Might');
    effectAdd(me, { name: 'A', uuid: 'a' }, 'Might');
    expect(me.effects.buff.map((e) => e.uuid)).toEqual(['uuid1']);

    effectAdd(me, { name: 'A', uuid: 'a' }, 'Might', {
      effect: { duration: -1 },
    });
    effectAdd(me, { name: 'A', uuid: 'a' }, 'Might');
    expect(me.effects.buff.map((e) => e.uuid)).toEqual(['uuid2']);

    me.effects.buff[0]!.effectInfo.charges = 1;
    effectAdd(me, { name: 'A', uuid: 'a' }, 'Might');
    expect(me.effects.buff.map((e) => e.uuid)).toEqual(['uuid4']);
  });

  it('keeps a permanent effect when another source casts it', () => {
    state.data.Aura = data('buff', { duration: -1 });
    const me = character();
    effectAdd(me, { name: 'A', uuid: 'a' }, 'Aura');
    effectAdd(me, { name: 'B', uuid: 'b' }, 'Aura');
    effectAdd(me, { name: 'B', uuid: 'b' }, 'Aura', {
      effect: { duration: 10 },
    });
    expect(me.effects.buff.map((e) => e.sourceUUID)).toEqual(['a']);
    expect(me.effects.buff[0]!.endsAt).toBe(-1);

    state.data.Aura = data('buff', { duration: -1, extra: { unique: true } });
    effectAdd(me, { name: 'C', uuid: 'c' }, 'Aura');
    expect(me.effects.buff.map((e) => e.sourceUUID)).toEqual(['a']);
  });

  it('lets another source replace a timed effect', () => {
    const me = character();
    effectAdd(me, { name: 'A', uuid: 'a' }, 'Might');
    effectAdd(me, { name: 'B', uuid: 'b' }, 'Might');
    expect(me.effects.buff.map((e) => e.sourceUUID)).toEqual(['b']);
  });

  it('runs use-only effects without storing them', () => {
    state.data.Potion = data('useonly', { meta: { effectRef: 'Potion' } });
    effectRefRegister('Potion', ref('Potion'));
    const me = character();
    effectAdd(me, '', 'Potion');
    expect(me.effects._hash).toEqual({});
    expect(state.log).toEqual(['create:Potion', 'recalc', 'apply:Potion']);
  });

  it('sends cast and apply messages', () => {
    state.data.Glow = data('buff', {
      meta: {
        castMessage: 'You light %target up.',
        castSfx: 'cast',
        applyMessage: 'You glow, %target.',
        applySfx: 'apply',
      },
    });
    const me = character();
    effectAdd(me, { name: 'Caster', uuid: 'caster' }, 'Glow');
    expect(state.messages).toEqual([
      { to: 'caster', message: 'You light Me up.', sfx: 'cast' },
      { to: me, message: 'You glow, Me.', sfx: 'apply' },
    ]);
  });

  it('skips cast messages to yourself, to no source and when disabled', () => {
    state.data.Glow = data('buff', {
      meta: { castMessage: 'cast', applyMessage: 'apply' },
    });
    const me = character();
    effectAdd(me, { name: 'Me', uuid: 'me' }, 'Glow');
    effectAdd(me, 'trap', 'Glow');
    expect(state.messages.map((m) => m.message)).toEqual(['apply', 'apply']);

    state.messages = [];
    effectAdd(me, { name: 'C', uuid: 'c' }, 'Glow', {
      effect: { extra: { disableMessages: true } },
    });
    expect(state.messages).toEqual([]);
  });

  it('replaces similar unique effects when created', () => {
    state.data.TigerStance = data('buff', {
      duration: -1,
      extra: { unique: 'Stance' },
    });
    state.data.TurtleStance = data('buff', {
      duration: -1,
      extra: { unique: 'Stance' },
    });
    const me = character();
    effectAdd(me, '', 'TigerStance');
    effectAdd(me, '', 'TurtleStance');
    expect(Object.keys(me.effects._hash)).toEqual(['TurtleStance']);
  });

  it('keeps similar unique effects that may overlap when equipped', () => {
    state.data.FireImbue = data('buff', {
      duration: -1,
      extra: { unique: 'Imbue', canOverlapUniqueIfEquipped: true },
    });
    state.data.IceImbue = data('buff', {
      extra: { unique: 'Imbue', canOverlapUniqueIfEquipped: true },
    });
    state.data.WindImbue = data('buff', {
      extra: { unique: 'Imbue' },
    });
    const me = character();
    effectAdd(me, '', 'FireImbue');
    effectAdd(me, '', 'IceImbue');
    expect(Object.keys(me.effects._hash)).toEqual(['IceImbue']);
    effectAdd(me, '', 'WindImbue');
    expect(Object.keys(me.effects._hash)).toEqual(['WindImbue']);
  });
});

describe('effectRemove', () => {
  const add = (me: ICharacter, name: string) => {
    effectAdd(me, '', name);
    return me.effects._hash[name]!;
  };

  beforeEach(() => {
    state.data.Hymn = data('buff', {
      meta: {
        effectRef: 'Hymn',
        recentlyRef: 'RecentlyHymn',
        unapplyMessage: 'Bye %target.',
      },
    });
    state.data.RecentlyHymn = data('debuff');
    effectRefRegister('Hymn', ref('Hymn'));
  });

  it('removes, recalculates, unapplies and applies the recently effect', () => {
    const me = character();
    const hymn = add(me, 'Hymn');
    state.log = [];
    state.messages = [];
    effectRemove(me, hymn);

    expect(me.effects.buff).toEqual([]);
    expect(me.effects._hash.Hymn).toBeUndefined();
    expect(me.effects._hash.RecentlyHymn).toBeDefined();
    expect(state.log).toEqual(['recalc', 'unapply:Hymn', 'recalc']);
    expect(state.messages).toEqual([{ to: me, message: 'Bye Me.' }]);
  });

  it('expires when asked and skips recently for permanent or disabled', () => {
    const me = character();
    const hymn = add(me, 'Hymn');
    hymn.endsAt = -1;
    state.log = [];
    effectRemove(me, hymn, true);
    expect(state.log).toEqual(['recalc', 'unapply:Hymn', 'expire:Hymn']);
    expect(me.effects._hash.RecentlyHymn).toBeUndefined();

    const again = add(me, 'Hymn');
    again.effectInfo.disableRecently = true;
    again.effectInfo.disableMessages = true;
    state.messages = [];
    effectRemove(me, again);
    expect(me.effects._hash.RecentlyHymn).toBeUndefined();
    expect(state.messages).toEqual([]);
  });

  it('keeps the hash entry while another copy remains', () => {
    const me = character();
    const first = add(me, 'Hymn');
    const second = { ...first, uuid: 'copy' };
    me.effects.buff.push(second);
    effectRemove(me, first);
    expect(me.effects.buff).toEqual([second]);
    expect(me.effects._hash.Hymn).toBe(first);
  });

  it('looks up data by the effect ref and logs unknown effects', () => {
    const me = character();
    const hymn = add(me, 'Hymn');
    hymn.effectName = 'Renamed';
    effectRemove(me, hymn);
    expect(me.effects.buff).toEqual([]);

    effectRemove(me, { effectName: 'Nope', uuid: 'x' } as IStatusEffect);
    expect(state.errors).toEqual([
      'EffectHelper: Effect {"effectName":"Nope","uuid":"x"} cannot be removed as no data could be found.',
    ]);
  });

  it('removes by name', () => {
    const me = character();
    add(me, 'Hymn');
    effectRemoveByName(me, 'Nothing');
    effectRemoveByName(me, 'RecentlyHymn');
    expect(me.effects.buff).toHaveLength(1);
    state.data.Song = data('buff');
    effectAdd(me, '', 'Song');
    effectRemoveByName(me, 'Song');
    expect(me.effects.buff.map((e) => e.effectName)).toEqual(['Hymn']);
    effectRemoveByName(me, 'Hymn');
    expect(me.effects.buff).toEqual([]);
    expect(state.errors).toEqual([
      'EffectHelper: Effect Nothing cannot be removed as no data could be found.',
    ]);
  });

  it('removes manually by name or uuid when the effect allows it', () => {
    state.data.Song = data('buff', { extra: { canRemove: true } });
    const me = character();
    const song = add(me, 'Song');
    effectRemoveManually(me, 'Other');
    expect(me.effects.buff).toEqual([song]);
    effectRemoveManually(me, song.uuid);
    expect(me.effects.buff).toEqual([]);

    const permanent = add(me, 'Song');
    permanent.endsAt = -1;
    effectRemoveManually(me, 'Song');
    expect(me.effects.buff).toEqual([permanent]);
    effectRemoveManually(me, 'Song', true);
    expect(me.effects.buff).toEqual([]);

    state.data.Song.effect.extra.canRemove = false;
    add(me, 'Song');
    effectRemoveManually(me, 'Song');
    expect(me.effects.buff).toHaveLength(1);
  });

  it('removes the first matching effect and checks data by ref', () => {
    state.data.Song = data('buff', { extra: { canRemove: true } });
    state.data.Other = data('buff', { extra: { canRemove: false } });
    const me = character();
    const first = add(me, 'Song');
    const second = { ...first, uuid: 'copy' };
    me.effects.buff.push(second);
    first.effectName = 'Other';
    first.effectRef = 'Song';
    second.effectName = 'Other';
    effectRemoveManually(me, 'Other');
    expect(me.effects.buff).toEqual([second]);

    me.effects.buff.push({ ...second, uuid: 'zz', effectRef: 'Missing' });
    effectRemoveManually(me, 'zz');
    expect(me.effects.buff).toHaveLength(2);
  });
});

describe('effectsTick', () => {
  it('only ticks effects whose data names a ref', () => {
    state.data.Plain = data('buff');
    effectRefRegister('Plain', ref('Plain'));
    const me = character();
    effectAdd(me, '', 'Plain');
    state.log = [];
    effectsTick(me);
    expect(state.log).toEqual([]);
  });

  it('ticks effects with a ref and removes expired ones', () => {
    state.data.Burn = data('debuff', { meta: { effectRef: 'Burn' } });
    state.data.Scald = data('debuff', { meta: { effectRef: 'Burn' } });
    state.data.Mark = data('debuff');
    effectRefRegister('Burn', ref('Burn'));
    const me = character();
    effectAdd(me, '', 'Burn');
    effectAdd(me, '', 'Mark', { effect: { duration: -1 } });
    effectAdd(me, '', 'Scald', { effect: { duration: 0 } });
    state.log = [];

    effectsTick(me);
    expect(state.log).toEqual([
      'tick:Burn',
      'tick:Burn',
      'recalc',
      'unapply:Burn',
      'expire:Burn',
    ]);
    expect(me.effects.debuff.map((e) => e.effectName)).toEqual([
      'Burn',
      'Mark',
    ]);

    vi.setSystemTime(NOW + 9_999);
    state.log = [];
    effectsTick(me);
    expect(state.log).toEqual(['tick:Burn']);
    vi.setSystemTime(NOW + 10_000);
    effectsTick(me);
    expect(me.effects.debuff.map((e) => e.effectName)).toEqual(['Mark']);
  });

  it('leaves alone effects that a tick removed', () => {
    state.data.Bleed = data('debuff', { meta: { effectRef: 'Bleed' } });
    state.data.Burn = data('debuff', {
      duration: 0,
      meta: { effectRef: 'Burn' },
    });
    state.data.Song = data('incoming', { meta: { effectRef: 'Song' } });
    const me = character();
    effectRefRegister(
      'Bleed',
      ref('Bleed', {
        tick: () => {
          state.log.push('tick:Bleed');
          effectsClearForDeath(me);
        },
      }),
    );
    effectRefRegister('Burn', ref('Burn'));
    effectRefRegister('Song', ref('Song'));
    effectAdd(me, '', 'Bleed');
    effectAdd(me, '', 'Burn');
    effectAdd(me, '', 'Song');
    state.log = [];

    effectsTick(me);
    expect(state.log.filter((x) => String(x).startsWith('tick'))).toEqual([
      'tick:Bleed',
    ]);
    expect(state.log.filter((x) => x === 'unapply:Burn')).toHaveLength(1);
    expect(state.log).not.toContain('expire:Burn');
  });

  it('ticks by the effect ref', () => {
    state.data.Burn = data('debuff', { meta: { effectRef: 'Burn' } });
    effectRefRegister('Burn', ref('Burn'));
    const me = character();
    effectAdd(me, '', 'Burn');
    me.effects.debuff[0]!.effectName = 'Big Burn';
    state.log = [];
    effectsTick(me);
    expect(state.log).toEqual(['tick:Burn']);
  });
});

describe('effectsClearForDeath', () => {
  it('keeps effects that persist through death', () => {
    state.data.Soul = data('buff', { extra: { persistThroughDeath: true } });
    state.data.Rage = data('buff');
    const me = character();
    effectAdd(me, '', 'Soul');
    effectAdd(me, '', 'Rage');
    const fury = {
      ...me.effects._hash.Soul!,
      uuid: 'f',
      effectName: 'Fury',
      effectRef: 'Soul',
    };
    me.effects.buff.push(fury);
    me.effects._hash.Fury = fury;
    effectsClearForDeath(me);
    expect(Object.keys(me.effects._hash)).toEqual(['Soul', 'Fury']);
  });
});

describe('incoming and outgoing effects', () => {
  it('floors damage with no incoming effects', () => {
    expect(
      effectsModifyIncomingDamage(character(), undefined, {
        damage: 9.9,
      } as never),
    ).toBe(9);
  });

  it('runs damage through every incoming effect, flooring each step', () => {
    effectRefRegister(
      'Shield',
      ref('Shield', { incoming: (_e, _c, _a, _args, dmg) => dmg * 0.5 }),
    );
    effectRefRegister(
      'Thorns',
      ref('Thorns', {
        incoming: (_e, _c, attacker, _args, dmg) =>
          attacker ? dmg + 1.5 : dmg,
      }),
    );
    const me = character();
    me.effects._hash = {
      Shield: { effectName: 'Shield' },
      Big: { effectName: 'Big', effectRef: 'Thorns' },
      Plain: { effectName: 'Plain' },
      Unknown: { effectName: 'Unknown' },
    } as never;
    effectRefRegister('Plain', ref('Plain'));
    const args = { damage: 9.9 } as never;
    expect(effectsModifyIncomingDamage(me, character(), args)).toBe(5);
    expect(effectsModifyIncomingDamage(me, undefined, args)).toBe(4);
  });

  it('runs every outgoing effect', () => {
    const seen: unknown[] = [];
    effectRefRegister(
      'Edge',
      ref('Edge', { outgoing: (...hookArgs) => seen.push(hookArgs) }),
    );
    const me = character();
    const target = character();
    const eff = { effectName: 'Sharp', effectRef: 'Edge' };
    me.effects._hash = {
      Sharp: eff,
      Plain: { effectName: 'Plain' },
      Gone: { effectName: 'Gone' },
    } as never;
    effectRefRegister('Plain', ref('Plain'));
    const args = { damage: 1 } as never;
    effectsHandleOutgoing(me, target, args);
    expect(seen).toEqual([[eff, me, target, args]]);
  });
});

describe('similar effects', () => {
  const withHash = (hash: Record<string, object>) => {
    const me = character();
    me.effects._hash = hash as never;
    return me;
  };

  it('finds effects by name, unique group or the excepted name', () => {
    const me = withHash({
      TigerStance: { effectInfo: {} },
      Ice: { effectInfo: { unique: 'Imbue' } },
      Plain: {},
    });
    expect(effectHasSimilar(me, 'Stance')).toBe(true);
    expect(effectHasSimilar(me, 'Imbue')).toBe(true);
    expect(effectHasSimilar(me, 'Aura')).toBe(false);
    expect(effectHasSimilar(me, 'Aura', 'Plain')).toBe(true);
    expect(effectHasSimilar(me, 'Aura', 'Missing')).toBe(false);
  });

  it('removes similar effects except the named one, permanents only when asked', () => {
    ['TigerStance', 'TurtleStance', 'BearStance', 'Ice', 'Fire'].forEach(
      (name) => (state.data[name] = data('buff')),
    );
    const me = character();
    ['TigerStance', 'TurtleStance', 'BearStance', 'Ice', 'Fire'].forEach(
      (name) => effectAdd(me, '', name),
    );
    me.effects._hash.BearStance!.endsAt = -1;
    me.effects._hash.Ice!.effectInfo.unique = 'Stance';
    me.effects._hash.Fire!.effectInfo.unique = 'Stance';
    me.effects._hash.Fire!.endsAt = -1;

    effectRemoveSimilar(me, 'Stance', 'TigerStance');
    expect(Object.keys(me.effects._hash)).toEqual([
      'TigerStance',
      'BearStance',
    ]);

    effectRemoveSimilar(me, 'Stance', 'TigerStance', true, true);
    expect(Object.keys(me.effects._hash)).toEqual([
      'TigerStance',
      'BearStance',
    ]);

    effectRemoveSimilar(me, 'Stance', 'Ice', true);
    expect(Object.keys(me.effects._hash)).toEqual([]);
  });

  it('keeps a unique effect when it is the excepted one', () => {
    state.data.Ice = data('buff', { extra: { unique: 'Imbue' } });
    const me = character();
    effectAdd(me, '', 'Ice');
    effectRemoveSimilar(me, 'Imbue', 'Ice', true);
    expect(Object.keys(me.effects._hash)).toEqual(['Ice']);
  });
});
