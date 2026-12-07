import type { SessionMessage } from 'claude-code';

import type { CompactResult } from '../../vendor/fast-jev/src/types';

export type HookFetchInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

export type HookFetchResponse = {
  status: number;
  ok: boolean;
  text: string;
};

export type HookFetch = (url: string, init?: HookFetchInit) => Promise<HookFetchResponse>;

export type SessionCompaction = {
  result: CompactResult;
  messages: SessionMessage[];
};
