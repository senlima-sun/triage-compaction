import { expect, test } from 'claude-code/testing';

import { archiveFileName } from './archive-file-name';

test('archiveFileName names an episode once and noise per compaction', () => {
  expect(archiveFileName('ep-4', 1_700)).toBe('ep-4.md');
  expect(archiveFileName('noise', 1_700)).toBe('noise-1700.md');
});
