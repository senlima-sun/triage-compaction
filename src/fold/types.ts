import type { SessionMessage } from 'claude-code';

export type ArchiveName = string;

export type ApplyTriageOptions = {
  preserveRecentMessages: number;
};

export type DropPlan = {
  buckets: (ArchiveName | undefined)[];
  /** tool_use_ids of an episode kept whole; Jev must leave them alone too. */
  heldCalls: string[];
};

export type PendingFold = {
  at: number;
  line: SessionMessage;
};

export type TriageApplied = {
  messages: SessionMessage[];
  archives: Record<ArchiveName, string>;
  folded: number;
  droppedNoise: number;
  condensed: number;
  heldCalls: string[];
};

export type ArchiveLocation = {
  configDir: string | undefined;
  home: string | undefined;
  plugin: string;
  sessionId: string;
};
