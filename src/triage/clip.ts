export function clip(text: string, maxChars: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();

  return flat.length > maxChars ? `${flat.slice(0, maxChars)}…` : flat;
}
