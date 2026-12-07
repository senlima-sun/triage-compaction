export function clipArchive(texts: readonly string[], maxChars: number, name: string): string {
  const whole = texts.join('\n');
  if (whole.length <= maxChars) return whole;

  const cut = whole.length - maxChars;

  return `[${cut} earlier characters of ${name} omitted]\n${whole.slice(cut)}`;
}
