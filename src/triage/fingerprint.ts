import type { SessionMessage } from 'claude-code';

import { hashText } from './hash-text';
import type { Fingerprint } from './types';

export const fingerprint = (message: SessionMessage): Fingerprint =>
  hashText(
    JSON.stringify([message.role, message.text, message.toolUses.map((use) => use.tool_use_id)]),
  );
