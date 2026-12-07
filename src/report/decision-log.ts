import type { CompactResult } from '../../vendor/fast-jev/src/types';

export const decisionLog = (result: CompactResult): string =>
  result.decisions
    .filter((d) => d.reason !== 'pinned')
    .map(
      (d) =>
        `${d.id}:${d.tool}:${d.action}/call=${d.keepCall.toFixed(2)}/result=${d.keepResult.toFixed(2)}`,
    )
    .join(' ');
