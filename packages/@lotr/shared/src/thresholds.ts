// marks every step newly dropped below. a drop through several steps still counts once
export function thresholdsCross(
  crossed: boolean[],
  stepPercent: number,
  percent: number,
): boolean {
  let didCross = false;

  for (let i = 1; i * stepPercent < 100; i++) {
    if (crossed[i] || percent >= i * stepPercent) continue;

    crossed[i] = true;
    didCross = true;
  }

  return didCross;
}
