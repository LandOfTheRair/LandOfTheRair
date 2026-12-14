import { itemExists } from '@lotr/content';
import { dbRedeemableCreate } from '@lotr/db';
import type { ILobbyCommand } from '../../../interfaces';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type { IServerGame } from '@lotr/interfaces';
import { messageGetSystemObject } from '@lotr/messages';
import { argsMergeObjectGet } from '@lotr/shared';

export class CreateRedeemable implements ILobbyCommand {
  name = '/redeemable';
  syntax = '/redeemable <redeemish>';

  async do(message: string, game: IServerGame, emit: (args) => void) {
    const redeemish = message.split('/redeemable ')[1]?.trim();
    if (!redeemish) return false;

    const redeemableArgs = argsMergeObjectGet(redeemish);

    if (redeemableArgs.item) {
      if (!itemExists(redeemableArgs.item)) {
        emit(
          messageGetSystemObject(`Item ${redeemableArgs.item} does not exist.`),
        );

        return true;
      }
    }

    try {
      const redeemable = await dbRedeemableCreate(redeemableArgs);
      if (!redeemable) {
        emit(
          messageGetSystemObject(
            `Could not create redeemable with args: "${redeemish}". Try again.`,
          ),
        );

        return true;
      }

      emit(
        messageGetSystemObject(
          `Created redeemable with the code: ${redeemable.code} - for "${redeemish}"`,
        ),
      );
    } catch (e: any) {
      emit(messageGetSystemObject(e.message));

      return true;
    }

    return true;
  }
}
