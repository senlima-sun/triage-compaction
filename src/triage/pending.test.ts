import { expect, test } from 'claude-code/testing';

import { scheduleTriage, triageSettled } from './pending';

test('scheduleTriage runs one job at a time and reruns only the latest queued one', async () => {
  const ran: string[] = [];
  let release = (): void => {};
  const gate = new Promise<void>((resolve) => (release = resolve));

  scheduleTriage(async () => {
    ran.push('first');
    await gate;
  });
  scheduleTriage(async () => void ran.push('second'));
  scheduleTriage(async () => void ran.push('third'));

  expect(ran).toEqual(['first']);

  release();
  await triageSettled();

  expect(ran).toEqual(['first', 'third']);
});

test('triageSettled resolves at once when nothing runs', async () => {
  await expect(triageSettled()).resolves.toBeUndefined();
});
