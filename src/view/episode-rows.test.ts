import { expect, test } from 'claude-code/testing';

import { episodeRows } from './episode-rows';

test('episodeRows lists open episodes first, then the newest resolved, and counts the rest', () => {
  const episodes = [
    { id: 'ep-1', title: 'a', status: 'resolved' as const, resolvedAt: 10 },
    { id: 'ep-2', title: 'b', status: 'open' as const, openedAt: 5 },
    { id: 'ep-3', title: 'c', status: 'resolved' as const, resolvedAt: 30 },
  ];

  const { rows, hidden } = episodeRows(episodes, 2);

  expect(rows.map((row) => row.id)).toEqual(['ep-2', 'ep-3']);
  expect(hidden).toBe(1);
});
