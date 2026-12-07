import { atom, read, update } from 'claude-code';
import type { ContextCategory, ModelUsage, On } from 'claude-code';

import { percent } from '../report/index';
import { formatTime } from '../triage/format-time';
import { cacheHit } from './cache-hit';
import { episodeRows } from './episode-rows';
import { formatTokens } from './format-tokens';

const contextFill = atom({ plugin: 'triage-compaction', key: 'context' } as const, null);
const ledgerView = atom({ plugin: 'triage-compaction', key: 'ledger' } as const, null);
const compactions = atom({ plugin: 'triage-compaction', key: 'compactions' } as const, []);
const isHidden = atom({ plugin: 'triage-compaction', key: 'isHidden' } as const, false);
const isExpanded = atom({ plugin: 'triage-compaction', key: 'isExpanded' } as const, false);
const isEpisodesOpen = atom({ plugin: 'triage-compaction', key: 'isEpisodesOpen' } as const, false);

const FREE = 'inactive';

type Breakdown = {
  rows: ContextCategory[];
  apiUsage: ModelUsage | null;
};

const clock = (at: number): string => {
  const date = new Date(at);

  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const breakdownOf = async (
  usage: () => Promise<{
    context: { breakdown?: { categories: ContextCategory[]; apiUsage: ModelUsage | null } };
  }>,
): Promise<Breakdown> => {
  try {
    const { breakdown } = (await usage()).context;

    return {
      rows: (breakdown?.categories ?? []).filter((row) => row.kind === 'used' && row.tokens > 0),
      apiUsage: breakdown?.apiUsage ?? null,
    };
  } catch {
    return { rows: [], apiUsage: null };
  }
};

export const registerBand = (on: On): void => {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e);

    const { Box, Button, Text } = $.ui.resolve(e);
    const fill = (await read($, contextFill)) ?? { window: 0, percent: undefined };
    const ledger = await read($, ledgerView);
    const latest = (await read($, compactions)).at(-1);
    const expanded = await read($, isExpanded);
    const episodesOpen = await read($, isEpisodesOpen);
    const { rows, apiUsage } = await breakdownOf(() => $.session.usage({ breakdown: 'summary' }));
    const hit = cacheHit(apiUsage);
    const used = rows.reduce((sum, row) => sum + row.tokens, 0);
    const open = ledger ? ledger.episodes.filter((one) => one.status === 'open').length : 0;
    const listed = episodeRows(ledger?.episodes ?? []);

    const facts = [
      fill.percent === undefined ? '' : `ctx ${Math.round(fill.percent)}%`,
      latest === undefined
        ? ''
        : `last compact ${clock(latest.at)} ${latest.before}→${latest.after ?? 'summary'} −${percent(latest.reduction)}`,
      hit === undefined ? '' : `cache ${percent(hit)}`,
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <Box flexDirection="column">
        <Box>
          <Text dimColor>triage </Text>
          {ledger === null || ledger.keep + ledger.episode + ledger.noise === 0 ? (
            <Text dimColor>nothing yet</Text>
          ) : (
            <Box>
              <Text color="success">keep {ledger.keep}</Text>
              <Text dimColor> · </Text>
              <Text color="suggestion">episode {ledger.episode}</Text>
              {open > 0 && <Text dimColor> ({open} open)</Text>}
              <Text dimColor> · noise {ledger.noise}</Text>
            </Box>
          )}
          {facts && (
            <Text dimColor wrap="truncate-end">
              {`   ${facts}`}
            </Text>
          )}
          <Text> </Text>
          {listed.rows.length > 0 && (
            <Button
              key="episodes"
              label={episodesOpen ? '▾ episodes' : '▸ episodes'}
              plain
              dimColor
              onPress={() => update($, isEpisodesOpen, (was) => !was)}
            />
          )}
          <Text> </Text>
          <Button
            key="breakdown"
            label={expanded ? '▾ breakdown' : '▸ breakdown'}
            plain
            dimColor
            onPress={() => update($, isExpanded, (was) => !was)}
          />
        </Box>
        {episodesOpen &&
          listed.rows.map((episode) => (
            <Box>
              <Text color={episode.status === 'open' ? 'suggestion' : 'success'}>
                {episode.status === 'open' ? '    ● ' : '    ✓ '}
              </Text>
              <Text>{`${episode.id.padEnd(7)}`}</Text>
              <Text dimColor>
                {`${formatTime(episode.resolvedAt ?? episode.openedAt ?? 0).padEnd(13)}`}
              </Text>
              <Text wrap="truncate-end">
                {episode.outcome ? `${episode.title} → ${episode.outcome}` : episode.title}
              </Text>
            </Box>
          ))}
        {episodesOpen && listed.hidden > 0 && (
          <Text dimColor>{`    … ${listed.hidden} older resolved (recall ep-N reads one)`}</Text>
        )}
        {expanded &&
          rows.map((row) => (
            <Box>
              <Text color={row.color}>{'    ■ '}</Text>
              <Text>{row.name.padEnd(22)}</Text>
              <Text dimColor>
                {formatTokens(row.tokens).padStart(6)}
                {'  '}
                {fill.window > 0 ? percent(row.tokens / fill.window).padStart(4) : ''}
              </Text>
            </Box>
          ))}
        {expanded && fill.window > 0 && (
          <Box>
            <Text color={FREE}>{'    ░ '}</Text>
            <Text>{'Free'.padEnd(22)}</Text>
            <Text dimColor>
              {formatTokens(Math.max(0, fill.window - used)).padStart(6)}
              {'  '}
              {percent(Math.max(0, fill.window - used) / fill.window).padStart(4)}
            </Text>
          </Box>
        )}
      </Box>
    );
  });
};
