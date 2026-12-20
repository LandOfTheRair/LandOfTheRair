// rawJSON fields are already text, so big data can cross threads without being copied piece by piece
export function rawJSONStringify({
  rawJSON,
  ...data
}: {
  rawJSON?: Record<string, string>;
  [key: string]: unknown;
}): string {
  const text = JSON.stringify(data);
  if (!rawJSON) return text;

  const rawFields = Object.entries(rawJSON).map(
    ([key, raw]) => `${JSON.stringify(key)}:${raw}`,
  );
  const fields = [text.slice(1, -1), ...rawFields].filter(Boolean);
  return `{${fields.join(',')}}`;
}
