import { expect, test } from 'claude-code/testing';

import { emptyLedger } from './empty-ledger';
import { renderPrompt } from './render-prompt';

const at = (hours: number, minutes: number) => new Date(2026, 10, 19, hours, minutes).getTime();

test('renderPrompt shows the time, the session, then only open episodes, before the messages', () => {
  const ledger = {
    ...emptyLedger(),
    goal: 'Ship the auth fix',
    focus: 'read src/auth.ts',
    focusSince: at(14, 50),
    episodes: {
      'ep-1': { title: 'Old lookup', status: 'resolved' as const, outcome: 'done' },
      'ep-2': { title: 'Debug auth test', status: 'open' as const, openedAt: at(14, 3) },
    },
  };

  const prompt = renderPrompt(
    ledger,
    [
      {
        id: 'm7',
        fingerprint: 'f',
        message: { role: 'user', text: 'still failing', toolUses: [] },
      },
    ],
    at(15, 2),
  );

  expect(prompt).toBe(
    'Now: 11-19 15:02\n\nSession:\n- goal: Ship the auth fix\n- focus: read src/auth.ts (since 11-19 14:50)\n\nOpen episodes:\n- ep-2 (opened 11-19 14:03): Debug auth test\n\nMessages:\n[m7 11-19 15:02] user: still failing',
  );
});

test('renderPrompt says when no episode is open', () => {
  expect(renderPrompt(emptyLedger(), [], 0).includes('\nOpen episodes:\n(none)\n')).toBe(true);
});
