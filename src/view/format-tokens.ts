export function formatTokens(tokens: number): string {
  if (tokens < 1000) return String(tokens);

  return `${(tokens / 1000).toFixed(tokens >= 100_000 ? 0 : 1)}k`;
}
