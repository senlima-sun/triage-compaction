export type ContextFill = {
  tokens?: number;
  window: number;
  percent?: number;
};

export type EpisodeView = {
  id: string;
  title: string;
  status: 'open' | 'resolved';
  outcome?: string;
  openedAt?: number;
  resolvedAt?: number;
};

export type LedgerView = {
  keep: number;
  noise: number;
  episode: number;
  episodes: EpisodeView[];
  updatedAt: number;
};

export type CompactionView = {
  at: number;
  before: number;
  after?: number;
  reduction: number;
  isFallback: boolean;
  triage: string;
  jev: string;
};

declare module 'claude-code' {
  interface PluginState {
    'triage-compaction': {
      context: ContextFill | null;
      ledger: LedgerView | null;
      compactions: CompactionView[];
      isHidden: boolean;
      isExpanded: boolean;
      isEpisodesOpen: boolean;
    };
  }
}
