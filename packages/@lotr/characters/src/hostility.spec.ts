import type { ICharacter } from '@lotr/interfaces';
import { Allegiance, Hostility, Stat } from '@lotr/interfaces';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@lotr/effects', () => ({
  hasEffect: (char: { fx?: string[] }, name: string) =>
    !!char.fx?.includes(name),
}));

vi.mock('./stats', () => ({
  getStat: (char: ICharacter, stat: Stat) => char.totalStats[stat] ?? 0,
}));

import { targetCheckForHostility } from './hostility';

let ids = 0;
const npc = (extra: object = {}) =>
  ({
    uuid: `c${ids++}`,
    agro: {},
    allegiance: Allegiance.None,
    totalStats: {},
    ...extra,
  }) as unknown as ICharacter;
const player = (extra: object = {}) => npc({ username: 'p', ...extra });

describe('targetCheckForHostility', () => {
  it('never targets itself, GMs or NeverAttack npcs', () => {
    const me = npc({ allegiance: Allegiance.Enemy });
    expect(targetCheckForHostility(me, me)).toBe(false);
    expect(
      targetCheckForHostility(player(), npc({ allegiance: Allegiance.GM })),
    ).toBe(false);
    const always = { hostility: Hostility.Always };
    expect(
      targetCheckForHostility(
        npc({ ...always, monsterGroup: 'NeverAttack' }),
        npc(always),
      ),
    ).toBe(false);
    expect(
      targetCheckForHostility(
        npc(always),
        npc({ ...always, monsterGroup: 'NeverAttack' }),
      ),
    ).toBe(false);
  });

  it('only attacks natural resources with a reputation for it', () => {
    const tree = npc({
      allegiance: Allegiance.NaturalResource,
      hostility: Hostility.Always,
    });
    expect(targetCheckForHostility(player(), tree)).toBe(false);
    expect(
      targetCheckForHostility(
        player({ allegianceReputation: { NaturalResource: 1 } }),
        tree,
      ),
    ).toBe(true);
  });

  it('is hostile on agro either way, before disguise and party rules', () => {
    const me = player({ partyName: 'a' });
    const target = player({ partyName: 'a', fx: ['Disguise'] });
    target.totalStats[Stat.CHA] = 5;
    me.agro[target.uuid] = 1;
    expect(targetCheckForHostility(me, target)).toBe(true);
    me.agro = {};
    target.agro[me.uuid] = 1;
    expect(targetCheckForHostility(me, target)).toBe(true);
  });

  it('lets a strong enough disguise win', () => {
    const enemy = () =>
      npc({ allegiance: Allegiance.Enemy, fx: ['Disguise'], totalStats: {} });
    const disguised = enemy();
    disguised.totalStats[Stat.CHA] = 10;
    const me = player();
    me.totalStats[Stat.WIL] = 9;
    expect(
      targetCheckForHostility(me, disguised, {
        allowTargettingNonHostile: true,
      }),
    ).toBe(false);
    me.totalStats[Stat.WIL] = 10;
    expect(
      targetCheckForHostility(me, disguised, {
        allowTargettingNonHostile: true,
      }),
    ).toBe(true);
    expect(
      targetCheckForHostility(
        me,
        npc({ allegiance: Allegiance.Enemy, totalStats: { [Stat.CHA]: 99 } }),
        { allowTargettingNonHostile: true },
      ),
    ).toBe(true);
  });

  it('makes pets follow their owner', () => {
    const owner = player();
    const pet = npc({ owner, allegiance: Allegiance.Enemy });
    expect(targetCheckForHostility(pet, owner)).toBe(false);
    expect(targetCheckForHostility(pet, player())).toBe(false);
    expect(
      targetCheckForHostility(pet, npc({ hostility: Hostility.Always })),
    ).toBe(true);
  });

  it('applies player rules', () => {
    const me = player({ partyName: 'a' });
    expect(
      targetCheckForHostility(me, player({ partyName: 'a' }), {
        allowTargettingNonHostile: true,
      }),
    ).toBe(false);
    expect(
      targetCheckForHostility(player(), player(), {
        allowTargettingNonHostile: true,
      }),
    ).toBe(false);
    expect(
      targetCheckForHostility(me, npc({ allegiance: Allegiance.Enemy })),
    ).toBe(false);
    expect(
      targetCheckForHostility(me, npc({ hostility: Hostility.Never })),
    ).toBe(false);
    expect(
      targetCheckForHostility(me, npc({ allegiance: Allegiance.Enemy }), {
        allowTargettingNonHostile: true,
      }),
    ).toBe(true);
    expect(
      targetCheckForHostility(me, npc({ hostility: Hostility.Always })),
    ).toBe(true);
    expect(
      targetCheckForHostility(me, npc({ hostility: Hostility.Faction })),
    ).toBe(false);
  });

  it('applies npc rules', () => {
    const enemy = npc({ allegiance: Allegiance.Enemy });
    expect(targetCheckForHostility(enemy, player())).toBe(true);
    expect(targetCheckForHostility(enemy, npc())).toBe(false);

    const faction = npc({
      hostility: Hostility.Faction,
      allegiance: Allegiance.Pirates,
    });
    const hated = npc({ allegiance: Allegiance.Royalty });
    expect(targetCheckForHostility(faction, hated)).toBe(false);
    faction.allegianceReputation = { [Allegiance.Royalty]: -100 };
    expect(targetCheckForHostility(faction, hated)).toBe(true);
    faction.allegianceReputation = {};
    hated.allegianceReputation = { [Allegiance.Pirates]: -100 };
    expect(targetCheckForHostility(faction, hated)).toBe(true);
    expect(
      targetCheckForHostility(
        npc({ allegiance: Allegiance.Royalty }),
        npc({
          allegiance: Allegiance.Pirates,
          allegianceReputation: { [Allegiance.Royalty]: -100 },
        }),
      ),
    ).toBe(false);

    const brawler = npc({ hostility: Hostility.Always, monsterGroup: 'a' });
    expect(targetCheckForHostility(brawler, npc({ monsterGroup: 'b' }))).toBe(
      true,
    );
    expect(targetCheckForHostility(npc({ monsterGroup: 'b' }), brawler)).toBe(
      true,
    );
    expect(targetCheckForHostility(brawler, npc({ monsterGroup: 'a' }))).toBe(
      false,
    );
  });
});

describe('targetCheckForHostility rule order', () => {
  it('checks self and GMs before agro', () => {
    const me = npc();
    me.agro[me.uuid] = 1;
    expect(targetCheckForHostility(me, me)).toBe(false);
    const gm = npc({ allegiance: Allegiance.GM });
    me.agro[gm.uuid] = 1;
    expect(targetCheckForHostility(me, gm)).toBe(false);
  });

  it('only applies NeverAttack between two npcs', () => {
    const never = { monsterGroup: 'NeverAttack' };
    expect(
      targetCheckForHostility(
        npc({ ...never, allegiance: Allegiance.Enemy }),
        player(),
      ),
    ).toBe(true);
    expect(
      targetCheckForHostility(
        player(),
        npc({ ...never, hostility: Hostility.Always }),
      ),
    ).toBe(true);
  });

  it('passes the options through a pet to its owner', () => {
    const pet = npc({ owner: player() });
    const enemy = npc({ allegiance: Allegiance.Enemy });
    expect(targetCheckForHostility(pet, enemy)).toBe(false);
    expect(
      targetCheckForHostility(pet, enemy, { allowTargettingNonHostile: true }),
    ).toBe(false);
  });

  it('protects party members and never-hostile enemies', () => {
    const allow = { allowTargettingNonHostile: true };
    expect(
      targetCheckForHostility(
        player({ partyName: 'a' }),
        player({ partyName: 'a', allegiance: Allegiance.Enemy }),
        allow,
      ),
    ).toBe(false);
    expect(
      targetCheckForHostility(
        player({ partyName: 'a' }),
        player({ partyName: 'b', allegiance: Allegiance.Enemy }),
        allow,
      ),
    ).toBe(true);
    expect(
      targetCheckForHostility(
        player(),
        npc({ allegiance: Allegiance.Enemy, hostility: Hostility.Never }),
      ),
    ).toBe(false);
  });
});
