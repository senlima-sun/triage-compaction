import { expect, test } from 'claude-code/testing';

import { parseReply } from './parse-reply';

test('parseReply reads a fenced JSON reply and drops malformed parts', () => {
  const reply = parseReply(
    'Here you go:\n```json\n{"labels":{"m1":"noise","m2":3,"m3":"ep:new:auth"},"episodes":[{"id":"ep:new:auth","title":"Auth test","status":"resolved","outcome":"fixed"},{"title":"no id"},{"id":"ep-2","status":"closed"}]}\n```',
  );

  expect(reply).toEqual({
    labels: { m1: 'noise', m3: 'ep:new:auth' },
    episodes: [
      { id: 'ep:new:auth', title: 'Auth test', status: 'resolved', outcome: 'fixed' },
      { id: 'ep-2' },
    ],
  });
});

test('parseReply reads the gist of a condensed message', () => {
  expect(
    parseReply('{"labels":{"m1":"condense"},"gists":{"m1":"chose < over <=","m2":3}}'),
  ).toEqual({ labels: { m1: 'condense' }, episodes: [], gists: { m1: 'chose < over <=' } });
});

test('parseReply answers null for a reply that is not the expected JSON', () => {
  expect(parseReply('I could not label these.')).toBeNull();
  expect(parseReply('{"labels": {"m1": "keep"')).toBeNull();
  expect(parseReply('{"episodes": []}')).toBeNull();
  expect(parseReply('{"labels": {}, "episodes": {}}')).toBeNull();
  expect(parseReply('{"labels": {"m1": "keep"}}')).toEqual({
    labels: { m1: 'keep' },
    episodes: [],
  });
});
