import { beforeEach, expect, it, vi } from 'vitest';
import { mapScriptExists, mapScriptHandleEvent, mapScriptSetup } from './run';

const t = vi.hoisted(() => ({
  data: {} as Record<string, any>,
  code: {} as Record<string, any>,
  log: [] as string[],
}));

vi.mock('@lotr/content', () => ({
  mapScriptDataGet: (name: string) => t.data[name],
}));
vi.mock('@lotr/world', () => ({
  worldMapScriptGet: (name: string) => t.code[name],
}));
vi.mock('./data', () => ({
  mapScriptDataSetup: (script: any) => t.log.push(`data setup ${script.name}`),
  mapScriptDataHandleEvent: (script: any, event: string) =>
    t.log.push(`data ${event} ${script.name}`),
}));

const game = {} as any;
const state = {} as any;
const mapFor = (script?: string) =>
  ({ name: 'Some-Map', properties: { script } }) as any;

beforeEach(() => {
  t.log = [];
  t.data = { Both: { name: 'Both' }, Data: { name: 'Data' } };
  const code = (name: string) => ({
    setup: () => t.log.push(`code setup ${name}`),
    handleEvent: (_: unknown, event: string) =>
      t.log.push(`code ${event} ${name}`),
  });
  t.code = { Both: code('Both'), Code: code('Code') };
});

it.each([
  ['Both', true],
  ['Data', true],
  ['Code', true],
  ['Neither', false],
])('knows whether %s exists', (name, exists) => {
  expect(mapScriptExists(name)).toBe(exists);
});

it.each([
  ['Both', ['data setup Both', 'code setup Both']],
  ['Data', ['data setup Data']],
  ['Code', ['code setup Code']],
  ['Neither', []],
  [undefined, []],
])('sets up %s by the script property', (name, log) => {
  mapScriptSetup(game, mapFor(name), state);
  expect(t.log).toEqual(log);
});

it.each([
  ['Both', ['data on:x Both', 'code on:x Both']],
  ['Data', ['data on:x Data']],
  ['Code', ['code on:x Code']],
  ['Neither', []],
  [undefined, []],
])('sends events to %s by the script property', (name, log) => {
  mapScriptHandleEvent(game, mapFor(name), state, 'on:x', {} as any);
  expect(t.log).toEqual(log);
});
