import type { ICharacter, IPlayer } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  threat: {} as Record<string, number>,
  players: new Set<string>(),
  pets: new Set<string>(),
  effects: new Set<string>(),
  removed: [] as string[],
  party: {} as Record<string, IPlayer[]>,
}));

vi.mock('@lotr/characters', () => ({
  getStat: (char: ICharacter) => state.threat[char.uuid] ?? 0,
  isPlayer: (char: ICharacter) => state.players.has(char.uuid),
  isPet: (char: ICharacter) => state.pets.has(char.uuid),
}));
vi.mock('@lotr/effects', () => ({
  hasEffect: (char: ICharacter, name: string) =>
    state.effects.has(`${char.uuid}:${name}`),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectRemoveByName: (char: ICharacter, name: string) =>
    state.removed.push(`${char.uuid}:${name}`),
}));
vi.mock('@lotr/world', () => ({
  worldPartyMembersInRange: (player: IPlayer) => state.party[player.uuid] ?? [],
}));

import { agroAdd, agroClear, agroForgetCharacter } from './agro';

const makeChar = (uuid: string, extra: object = {}) =>
  ({ uuid, agro: {}, ...extra }) as unknown as ICharacter;

const makePlayer = (uuid: string) => {
  state.players.add(uuid);
  return makeChar(uuid) as IPlayer;
};

beforeEach(() => {
  state.threat = {};
  state.players = new Set();
  state.pets = new Set();
  state.effects = new Set();
  state.removed = [];
  state.party = {};
});

describe('agroAdd', () => {
  it('adds agro both ways, boosted by both threat multipliers', () => {
    const a = makeChar('a');
    const b = makeChar('b');
    state.threat = { a: 0.5, b: 0.25 };
    agroAdd(a, b, 4);
    expect(a.agro).toEqual({ b: 7 });
    expect(b.agro).toEqual({ a: 7 });
    agroAdd(a, b, 4);
    expect(a.agro).toEqual({ b: 14 });
  });

  it('ignores owners and their pets, and shared monster groups', () => {
    const owner = makeChar('owner');
    const pet = makeChar('pet', { owner });
    agroAdd(pet, owner, 5);
    agroAdd(owner, pet, 5);
    expect(owner.agro).toEqual({});
    expect(pet.agro).toEqual({});

    const orc1 = makeChar('o1', { monsterGroup: 'orc' });
    const orc2 = makeChar('o2', { monsterGroup: 'orc' });
    const elf = makeChar('e', { monsterGroup: 'elf' });
    agroAdd(orc1, orc2, 5);
    expect(orc1.agro).toEqual({});
    agroAdd(orc1, elf, 5);
    expect(orc1.agro).toEqual({ e: 5 });
  });

  it('only checks monster groups when both have one', () => {
    const a = makeChar('a', { monsterGroup: 'orc' });
    const b = makeChar('b');
    agroAdd(a, b, 1);
    agroAdd(b, a, 1);
    expect(a.agro).toEqual({ b: 2 });
  });

  it('breaks invisibility and shadowmeld, even for negative agro', () => {
    const a = makeChar('a');
    state.effects = new Set(['a:Invisibility', 'a:Shadowmeld', 'b:Hidden']);
    agroAdd(a, makeChar('b'), -5);
    expect(state.removed).toEqual(['a:Invisibility', 'a:Shadowmeld']);
    expect(a.agro).toEqual({});

    state.effects = new Set(['a:Shadowmeld']);
    state.removed = [];
    agroAdd(a, makeChar('b'), 1);
    expect(state.removed).toEqual(['a:Shadowmeld']);
  });

  it('ignores negative agro but still spreads zero agro to the party', () => {
    const npc = makeChar('n');
    const p = makePlayer('p');
    state.party = { p: [makePlayer('f')] };
    npc.agro = { p: 5 };
    agroAdd(p, npc, -3);
    expect(npc.agro).toEqual({ p: 5 });
    agroAdd(p, npc, 0);
    expect(npc.agro).toEqual({ p: 5, f: 1 });
  });

  it('drops agro that falls to zero or less', () => {
    const a = makeChar('a');
    const b = makeChar('b');
    state.threat = { a: -1 };
    agroAdd(a, b, 5);
    expect(a.agro).toEqual({});
    expect(b.agro).toEqual({});
  });

  it('spreads a point of agro to party members of the player side', () => {
    const p = makePlayer('p');
    const friend = makePlayer('f');
    state.party = { p: [friend] };
    const npc = makeChar('n');

    agroAdd(p, npc, 3);
    expect(npc.agro).toEqual({ p: 3, f: 1 });
    expect(friend.agro).toEqual({ n: 1 });

    agroAdd(npc, p, 3);
    expect(npc.agro).toEqual({ p: 6, f: 2 });
    expect(friend.agro).toEqual({ n: 2 });
  });

  it('does not spread between two players or two npcs', () => {
    const p = makePlayer('p');
    const q = makePlayer('q');
    state.party = {
      p: [makePlayer('f')],
      q: [makePlayer('g')],
      n: [makePlayer('h')],
      m: [makePlayer('i')],
    };
    agroAdd(p, q, 1);
    expect(p.agro).toEqual({ q: 1 });
    expect(q.agro).toEqual({ p: 1 });

    const n = makeChar('n');
    const m = makeChar('m');
    agroAdd(n, m, 1);
    expect(n.agro).toEqual({ m: 1 });
    expect(m.agro).toEqual({ n: 1 });
  });

  it('passes the boosted pet agro up to the owner', () => {
    const owner = makeChar('owner');
    const pet = makeChar('pet', { owner });
    state.pets.add('pet');
    state.threat = { pet: 1, owner: 0.5 };
    const target = makeChar('t');
    agroAdd(pet, target, 2);
    expect(pet.agro).toEqual({ t: 4 });
    expect(owner.agro).toEqual({ t: 6 });
    expect(target.agro).toEqual({ pet: 4, owner: 6 });
  });

  it('spreads agro to the party of a pet owner', () => {
    const owner = makePlayer('owner');
    state.party = { owner: [makePlayer('f')] };
    state.pets.add('pet');
    const target = makeChar('t');
    agroAdd(makeChar('pet', { owner }), target, 2);
    expect(target.agro).toEqual({ pet: 2, owner: 2, f: 1 });
  });

  it('does not pass agro up from a non-pet that has an owner', () => {
    const owner = makeChar('owner');
    agroAdd(makeChar('minion', { owner }), makeChar('t'), 2);
    expect(owner.agro).toEqual({});
  });

  it('skips pets without an owner', () => {
    state.pets.add('pet');
    const target = makeChar('t');
    agroAdd(makeChar('pet'), target, 2);
    expect(target.agro).toEqual({ pet: 2 });
  });
});

describe('agroClear', () => {
  it('clears agro for the target and its party when an npc forgets a player', () => {
    const npc = makeChar('n');
    const p = makePlayer('p');
    state.party = { p: [makePlayer('f')] };
    npc.agro = { p: 5, f: 1, x: 2 };
    agroClear(npc, p);
    expect(npc.agro).toEqual({ x: 2 });
  });

  it('only clears the target otherwise', () => {
    const p = makePlayer('p');
    const q = makePlayer('q');
    state.party = { q: [makePlayer('f')] };
    p.agro = { q: 5, f: 1 };
    agroClear(p, q);
    expect(p.agro).toEqual({ f: 1 });

    const npc = makeChar('n');
    const other = makeChar('o');
    state.party.o = [makePlayer('f')];
    npc.agro = { o: 1, f: 1 };
    agroClear(npc, other);
    expect(npc.agro).toEqual({ f: 1 });
  });
});

describe('agroForgetCharacter', () => {
  it('removes the character from everyone it had agro with', () => {
    const rat = makeChar('rat', { agro: { me: 5, gone: 2 } });
    const me = makeChar('me', { agro: { rat: 5, bat: 1 } });

    agroForgetCharacter(rat, (uuid) => (uuid === 'me' ? me : undefined));

    expect(me.agro).toEqual({ bat: 1 });
    expect(rat.agro).toEqual({});
  });
});
