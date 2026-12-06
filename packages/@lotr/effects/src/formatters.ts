import type { IStatusEffectData } from '@lotr/interfaces';

// one shared formatter, since building one per number is slow on the effect hot path
const numberFormat = new Intl.NumberFormat();

export function formatEffectMessage(
  message: string,
  effectData: IStatusEffectData,
): string {
  const potency = Math.floor(effectData.effect.extra.potency ?? 0);
  const text = message || '';
  if (!text.includes('%potency')) return text;

  const potency2 = Math.floor(potency / 2);
  const potency5 = Math.floor(potency / 5);
  const potency10 = Math.floor(potency / 10);
  return text
    .split('%potency10')
    .join(numberFormat.format(potency10))
    .split('%potency5')
    .join(numberFormat.format(potency5))
    .split('%potency2')
    .join(numberFormat.format(potency2))
    .split('%potency')
    .join(numberFormat.format(potency));
}
