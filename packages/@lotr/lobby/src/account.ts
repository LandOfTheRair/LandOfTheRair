import type { Account } from '@lotr/db';
import { dbAccountSave, dbPrepareForTransmission } from '@lotr/db';
import type { IAccount } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { wsSendToSocket } from '@lotr/transmission';

export function lobbyAccountUpdate(account: IAccount): void {
  wsSendToSocket(account.username, {
    action: GameAction.SetAccount,
    account: dbPrepareForTransmission(account),
  });
}

export async function lobbyAccountSave(account: IAccount): Promise<void> {
  await dbAccountSave(account as Account);
  lobbyAccountUpdate(account);
}
