export const appendArchive = (existing: string, text: string): string =>
  existing ? `${existing}\n${text}` : text;
