import type { SessionMessage } from 'claude-code';
import { expect, test } from 'claude-code/testing';

import { condensedLine } from './condensed-line';
import { emptyLedger } from './empty-ledger';
import { fingerprint } from './fingerprint';
import { foldLine } from './fold-line';
import { untriagedEntries } from './untriaged-entries';

const transcript: SessionMessage[] = [
  { role: 'user', text: 'Fix the test.', toolUses: [] },
  { role: 'assistant', text: '', toolUses: [{ tool_use_id: 't1', tool: 'Read', input: {} }] },
  {
    role: 'user',
    text: '',
    toolUses: [],
    toolResults: [{ tool_use_id: 't1', text: 'x', isError: false }],
  },
  { role: 'assistant', text: 'ok', toolUses: [] },
  { role: 'assistant', text: 'ok', toolUses: [] },
];

test('untriagedEntries skips tool_result-only messages and duplicate fingerprints', () => {
  const entries = untriagedEntries(transcript, emptyLedger());

  expect(entries.map((entry) => entry.id)).toEqual(['m0', 'm1', 'm3']);
});

test('untriagedEntries skips what the ledger already triaged', () => {
  const ledger = { ...emptyLedger(), triaged: [fingerprint(transcript[0]!)] };

  expect(untriagedEntries(transcript, ledger).map((entry) => entry.id)).toEqual(['m1', 'm3']);
});

test('untriagedEntries never sends a fold line to triage', () => {
  const folded: SessionMessage[] = [
    transcript[0]!,
    foldLine('ep-1', { title: 'Fix auth', status: 'resolved', outcome: 'done' }),
    transcript[3]!,
  ];

  expect(untriagedEntries(folded, emptyLedger()).map((entry) => entry.id)).toEqual(['m0', 'm2']);
});

test('untriagedEntries never sends a condensed line to triage', () => {
  const condensed: SessionMessage[] = [
    transcript[0]!,
    condensedLine(
      'user',
      '(frustrated) answered without reading the file; always read the file first',
      undefined,
      'c-1a2b3c4d',
    ),
    {
      role: 'assistant',
      text: '[condensed 11-19 14:03] chose < over <= (original: recall condensed)',
      toolUses: [],
    },
  ];

  expect(untriagedEntries(condensed, emptyLedger()).map((entry) => entry.id)).toEqual(['m0']);
});
