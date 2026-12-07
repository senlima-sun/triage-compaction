import { CONDENSED_ENTRY_START, condensedHeader } from '../fold/index';

export function findCondensedEntry(texts: readonly string[], id: string): string | undefined {
  const header = `${condensedHeader(id)}\n`;

  const entry = texts
    .flatMap((text) => text.split(CONDENSED_ENTRY_START))
    .find((piece) => piece.startsWith(header));

  return entry === undefined ? undefined : `${entry.trimEnd()}\n`;
}
