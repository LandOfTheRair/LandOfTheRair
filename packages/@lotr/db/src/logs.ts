import { ObjectId } from 'mongodb';
import { dbSave } from './database';
import { LogEntry } from './models/orm/LogEntry';

export async function dbLogEntryAdd(message: string, extraData = {}) {
  const entry = new LogEntry();
  entry._id = new ObjectId();
  entry.timestamp = Date.now();
  entry.message = message;
  entry.extraData = extraData;

  await dbSave(entry);
}
