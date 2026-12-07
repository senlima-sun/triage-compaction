import type { TriageTally } from './types';

export const tallyLine = ({ noise, keep, episode, resolved }: TriageTally): string =>
  `triage: labeled ${noise} noise, ${keep} keep, ${episode} episode; ${resolved} episode(s) resolved`;
