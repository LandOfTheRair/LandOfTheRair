import { consoleError } from '@lotr/logger';
import { dbCollectionGet } from './database';
import { Ground } from './models/orm/Ground';

export async function dbGroundRemove(map: string): Promise<any> {
  const groundColl = dbCollectionGet(Ground);
  return groundColl.deleteOne({ map });
}

export async function dbGroundsRemoveByParty(partyName: string): Promise<any> {
  const groundColl = dbCollectionGet(Ground);
  return groundColl.deleteMany({ partyName });
}

export async function dbGroundsSave(grounds: Ground[]): Promise<any> {
  if (grounds.length === 0) return;

  const groundColl = dbCollectionGet(Ground);

  const massOp = groundColl.initializeUnorderedBulkOp();
  grounds.forEach((ground) => {
    massOp
      .find({ map: ground.map })
      .upsert()
      .updateOne({
        $set: {
          ground: ground.ground,
          spawners: ground.spawners,
          treasureChests: ground.treasureChests,
          ...(ground.partyName ? { partyName: ground.partyName } : {}),
          savedAt: Date.now(),
        },
      });
  });

  try {
    return await massOp.execute();
  } catch (e) {
    consoleError(
      'GroundSave',
      e as Error,
      `There was an error saving the ground. Typically, this is some awkward error with Solokar and not having a party name.`,
    );
  }
}
