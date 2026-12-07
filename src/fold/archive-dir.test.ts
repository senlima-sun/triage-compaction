import { expect, test } from 'claude-code/testing';

import { appendArchive } from './append-archive';
import { archiveDir } from './archive-dir';

const at = { plugin: 'triage-compaction', sessionId: 's1' };

test('archiveDir prefers CLAUDE_CONFIG_DIR over HOME', () => {
  expect(archiveDir({ ...at, configDir: '/cfg', home: '/Users/me' })).toBe(
    '/cfg/plugins/data/triage-compaction/s1',
  );

  expect(archiveDir({ ...at, configDir: undefined, home: '/Users/me' })).toBe(
    '/Users/me/.claude/plugins/data/triage-compaction/s1',
  );
});

test('archiveDir refuses to guess without either variable', () => {
  expect(() => archiveDir({ ...at, configDir: '', home: undefined })).toThrow();
});

test('appendArchive keeps what an earlier compaction archived', () => {
  expect(appendArchive('', 'a\n')).toBe('a\n');
  expect(appendArchive('a\n', 'b\n')).toBe('a\n\nb\n');
});
