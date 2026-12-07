import type { SessionMessage } from 'claude-code';

import { compact } from '../../vendor/fast-jev/src/compact';
import type { HookConfig } from '../config/index';
import { heldAsker } from './held-asker';
import { jevAsker } from './jev-asker';
import { toSessionMessages } from './to-session-messages';
import type { HookFetch, SessionCompaction } from './types';

export async function compactSession(
  messages: readonly SessionMessage[],
  config: HookConfig,
  fetchFn: HookFetch,
  heldCalls: ReadonlySet<string> = new Set(),
): Promise<SessionCompaction> {
  if (!config.apiKey) throw new Error('TYPESAFE_API_KEY is not configured');

  const asker = heldAsker(jevAsker(fetchFn, config.apiKey, config.model), messages, heldCalls);
  const result = await compact(messages, asker, config);

  return { result, messages: toSessionMessages(messages, result.messages) };
}
