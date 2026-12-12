import { MacroCommand, worldPlayerGet, worldPlayersAll } from '@lotr/core';
import * as lotrCharacters from '@lotr/characters';
import * as lotrContent from '@lotr/content';
import * as lotrCore from '@lotr/core';
import * as lotrCurrency from '@lotr/currency';
import * as lotrDb from '@lotr/db';
import * as lotrDiscord from '@lotr/discord';
import * as lotrEffects from '@lotr/effects';
import * as lotrEffectsEngine from '@lotr/effects-engine';
import * as lotrEquipment from '@lotr/equipment';
import * as lotrExp from '@lotr/exp';
import * as lotrGround from '@lotr/ground';
import * as lotrGuilds from '@lotr/guilds';
import * as lotrInitializers from '@lotr/initializers';
import * as lotrInterfaces from '@lotr/interfaces';
import * as lotrInventory from '@lotr/inventory';
import * as lotrLobby from '@lotr/lobby';
import * as lotrLogger from '@lotr/logger';
import * as lotrMessages from '@lotr/messages';
import * as lotrPremium from '@lotr/premium';
import * as lotrProcgen from '@lotr/procgen';
import * as lotrQuests from '@lotr/quests';
import * as lotrRng from '@lotr/rng';
import * as lotrShared from '@lotr/shared';
import * as lotrTransmission from '@lotr/transmission';
import * as lotrVisibility from '@lotr/visibility';
import * as lotrWorld from '@lotr/world';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';

const lotrPackages = {
  characters: lotrCharacters,
  content: lotrContent,
  core: lotrCore,
  currency: lotrCurrency,
  db: lotrDb,
  discord: lotrDiscord,
  effects: lotrEffects,
  effectsEngine: lotrEffectsEngine,
  equipment: lotrEquipment,
  exp: lotrExp,
  ground: lotrGround,
  guilds: lotrGuilds,
  initializers: lotrInitializers,
  interfaces: lotrInterfaces,
  inventory: lotrInventory,
  lobby: lotrLobby,
  logger: lotrLogger,
  messages: lotrMessages,
  premium: lotrPremium,
  procgen: lotrProcgen,
  quests: lotrQuests,
  rng: lotrRng,
  shared: lotrShared,
  transmission: lotrTransmission,
  visibility: lotrVisibility,
  world: lotrWorld,
};

export class GMEval extends MacroCommand {
  override aliases = ['@eval', '@exec', '@evalj'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    try {
      const result = this.myEval.call({}, args.stringArgs, {
        game: this.game,
        player,
      });
      switch (args.calledAlias) {
        case '@exec': {
          this.sendMessage(player, 'Command Executed');
          break;
        }

        case '@evalj': {
          this.sendMessage(
            player,
            `Command Result<br>${JSON.stringify(result, null, 2).replace(/\n/g, '<br>')}`,
          );

          args.callbacks.emit({
            type: GameServerResponse.SendAlert,
            title: `Command Result`,
            content: JSON.stringify(result, null, 2),
          });
          break;
        }

        default: {
          this.sendMessage(player, `Command Result<br>${result}`);
          args.callbacks.emit({
            type: GameServerResponse.SendAlert,
            title: `Command Result`,
            content: result,
          });
          break;
        }
      }
    } catch (error) {
      this.sendMessage(player, `Eval Error: ${error}`);
    }
  }

  /**
   * Evaluate a string of code.
   * Properties you'll have access to when you write a js function:
   * * me - this is the player executing the function
   * * game - a reference to the game object, which should let you do basically anything
   * * effects - the effect engine functions, such as effects.effectAdd(me, '', 'Name')
   * * lotr - every @lotr package by camelCased name, such as lotr.core.npcMakeElite(me)
   *
   * Functions you'll have access to when you write a js function:
   * * json(obj) - serialize an object to a json string
   * * props(obj) - get the property names of an object
   * * players() - get all players in the game
   * * user(username) - get a player by username
   */
  myEval(this: any, script: string, context: any) {
    const me = context.player;
    const game = context.game;
    const effects = lotrEffectsEngine;
    const lotr = lotrPackages;
    const json = (obj: any) => JSON.stringify(obj, null, 2);
    const props = (obj: any) => Object.getOwnPropertyNames(obj);
    const players = () => worldPlayersAll();
    const user = (username: string) => worldPlayerGet(username);

    // eslint-disable-next-line no-eval
    return eval(script);
  }
}
