import type { ArchiveLocation } from './types';

export function archiveDir({ configDir, home, plugin, sessionId }: ArchiveLocation): string {
  const root = configDir || (home ? `${home}/.claude` : undefined);
  if (!root) throw new Error('neither CLAUDE_CONFIG_DIR nor HOME is set');

  return `${root}/plugins/data/${plugin}/${sessionId}`;
}
