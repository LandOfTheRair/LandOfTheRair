import { set } from 'lodash';
import { CensorSensor } from 'censor-sensor';

const censorSensor = new CensorSensor();
censorSensor.disableTier(2);
censorSensor.disableTier(3);
censorSensor.disableTier(4);

export function hasProfanity(check: string): boolean {
  return censorSensor.isProfane(check);
}

// a missing username used as an object key reads as one of these
const MISSING_VALUE_NAMES = ['undefined', 'null'];

// usernames key plain objects, where a name like constructor already resolves to something
export function usernameIsReserved(username: string): boolean {
  return username in Object.prototype || MISSING_VALUE_NAMES.includes(username);
}

export function truncateMessage(message: string): string {
  return message.substring(0, 200);
}

export function cleanMessage(msg: string): string {
  return censorSensor.cleanProfanity(msg).trim();
}

// make sure numbers are cleaned up appropriately because js lets you do some dumb shit
export function cleanNumber(
  num: number | string,
  defaultValue = 0,
  opts: { round?: boolean; floor?: boolean; abs?: boolean } = {},
): number {
  num = +num;
  if (isNaN(num)) return defaultValue;
  if (!isFinite(num)) return defaultValue;

  if (opts.round) num = Math.round(num);
  if (opts.floor) num = Math.floor(num);
  if (opts.abs) num = Math.abs(num);

  return num;
}

export function argsMergeObjectGet(args: string): any {
  const matches = args.match(/(?:[^\s"']+|['"][^'"]*["'])+/g) || [];

  const mergeObj = matches.reduce((obj, prop) => {
    const propData = prop.split('=');
    const key = propData[0]!;
    let val: string | number | boolean = propData[1]!;

    if (!val) return obj;

    val = val.trim();

    if (!isNaN(+val)) {
      val = +val;
    } else if (val.startsWith('"')) {
      val = val.substring(1, val.length - 1);
    }

    if (val === 'false') val = false;
    if (val === 'true') val = true;

    set(obj, key.trim(), val);
    return obj;
  }, {});

  return mergeObj;
}
