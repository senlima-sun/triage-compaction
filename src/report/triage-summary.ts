import type { TriageApplied } from '../fold/index';

export const triageSummary = ({ droppedNoise, folded, condensed }: TriageApplied): string =>
  `dropped ${droppedNoise} noise, folded ${folded} episode(s), condensed ${condensed} message(s)`;
