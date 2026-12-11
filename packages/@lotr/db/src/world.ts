import { dbFindSingle, dbSave } from './database';
import { WorldSettings } from './models/orm/WorldSettings';

let settings: WorldSettings;

export function dbWorldMotdGet() {
  return settings.motd;
}

export function dbWorldRunningGet() {
  return settings.running ?? false;
}

async function dbWorldSettingsSave() {
  await dbSave(settings);
}

export async function dbWorldSettingsLoad() {
  settings = (await dbFindSingle<WorldSettings>(WorldSettings, {
    _id: { $exists: true },
  })) as WorldSettings;

  if (!settings) {
    settings = new WorldSettings();
    settings.motd = 'Welcome to Land of the Rair!';
    dbWorldSettingsSave();
  }
}

export async function dbWorldRunningSave() {
  settings.running = true;
  await dbSave(settings);
}

export async function dbWorldStoppedSave() {
  settings.running = false;
  await dbSave(settings);
}

export function dbWorldMotdSet(motd: string) {
  settings.motd = motd;
  dbWorldSettingsSave();
}

export function dbWorldSpellMultiplierSet(
  spell: string,
  override: number,
): Promise<void> {
  if (override === 0) {
    delete settings.spellPotencyMultiplierOverrides[spell];
  } else {
    settings.spellPotencyMultiplierOverrides[spell] = override;
  }

  return dbWorldSettingsSave();
}

export function dbWorldSpellMultiplierGet(spell: string): number {
  return settings.spellPotencyMultiplierOverrides[spell] ?? 0;
}

export function dbWorldSpellMultipliersGet(): Record<string, number> {
  return settings.spellPotencyMultiplierOverrides;
}

export function dbWorldMapBonusXPToggle(map: string): Promise<void> {
  settings.bonusXPSkillGainMaps[map] = !settings.bonusXPSkillGainMaps[map];
  return dbWorldSettingsSave();
}

export function dbWorldMapBonusXPGet(map: string): boolean {
  return !!settings.bonusXPSkillGainMaps[map];
}
