import type { SessionMessage } from 'claude-code';

export type Fingerprint = string;

export type EpisodeId = string;

export type Condensed = { gist: string };

export type Label = 'noise' | 'keep' | { episode: EpisodeId } | Condensed;

export type Episode = {
  title: string;
  status: 'open' | 'resolved';
  outcome?: string;
  openedAt?: number;
  resolvedAt?: number;
};

export type SessionState = {
  goal?: string;
  focus?: string;
};

export type Ledger = SessionState & {
  focusSince?: number;
  labels: Record<Fingerprint, Label>;
  seenAt: Record<Fingerprint, number>;
  episodes: Record<EpisodeId, Episode>;
  triaged: Fingerprint[];
  updatedAt: number;
};

export type TriageEntry = {
  id: string;
  fingerprint: Fingerprint;
  message: SessionMessage;
};

export type ReplyEpisode = {
  id: string;
  title?: string;
  status?: Episode['status'];
  outcome?: string;
};

export type TriageReply = {
  labels: Record<string, string>;
  episodes: ReplyEpisode[];
  gists?: Record<string, string>;
  session?: SessionState;
};

export type TriageTally = {
  noise: number;
  keep: number;
  episode: number;
  resolved: number;
};

export type LedgerStamp = {
  key: string;
  updatedAt: number;
  bytes: number;
};
