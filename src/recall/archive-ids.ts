import { EPISODE_FILE_PATTERN, STAMPED_ARCHIVES } from '../fold/index';

export function archiveIds(fileNames: readonly string[]): string[] {
  const episodes = fileNames
    .map((name) => EPISODE_FILE_PATTERN.exec(name)?.[1])
    .filter((number) => number !== undefined)
    .map(Number)
    .toSorted((a, b) => a - b)
    .map((number) => `ep-${number}`);

  const stamped = Object.entries(STAMPED_ARCHIVES)
    .filter(([, pattern]) => fileNames.some((name) => pattern.test(name)))
    .map(([name]) => name);

  return [...episodes, ...stamped];
}
