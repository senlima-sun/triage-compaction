export function missingArchive(requested: string, ids: readonly string[]): string {
  const available =
    ids.length > 0
      ? `Recallable here: ${ids.join(', ')}.`
      : 'Nothing has been archived in this session yet.';

  return `No archive "${requested}" in this session. ${available}`;
}
