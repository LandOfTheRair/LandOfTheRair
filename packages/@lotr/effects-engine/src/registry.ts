import type { IEffectRef } from '@lotr/interfaces';

const effectRefs: Record<string, IEffectRef> = {};

export function effectRefRegister(name: string, ref: IEffectRef): void {
  effectRefs[name] = ref;
}

export function effectRefGet(name: string): IEffectRef | undefined {
  return effectRefs[name];
}
