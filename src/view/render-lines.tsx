import type { On } from 'claude-code';

import { CONDENSED_LINE_PATTERN, FOLD_LINE_PATTERN, STATE_LINE_PATTERN } from '../triage/constants';
import { condensedGist, foldLineParts, stateLineParts } from './line-parts';

/**
 * Draws the lines a compaction leaves in the transcript as short rows. Only the drawing changes:
 * the stored text, which the model reads and `recall` depends on, stays as it is.
 */
export const registerLines = (on: On): void => {
  on(
    'ui.render',
    { component: 'AssistantMessage', props: { text: FOLD_LINE_PATTERN } },
    ($, e, next) => {
      const parts = foldLineParts(e.props.text);
      if (!parts) return next(e);

      const { Text } = $.ui.resolve(e);

      return (
        <Text wrap="truncate-end" maxLines={1}>
          <Text color="success">✓ </Text>
          <Text dimColor>{`${parts.id} `}</Text>
          {parts.title}
          {parts.outcome && <Text dimColor>{` → ${parts.outcome}`}</Text>}
        </Text>
      );
    },
  );

  on(
    'ui.render',
    { component: 'AssistantMessage', props: { text: STATE_LINE_PATTERN } },
    ($, e, next) => {
      const parts = stateLineParts(e.props.text);
      if (!parts) return next(e);

      const { Box, Text } = $.ui.resolve(e);

      return (
        <Box flexDirection="column">
          {parts.goal && (
            <Text maxLines={2}>
              <Text color="suggestion">◆ Goal </Text>
              {parts.goal}
            </Text>
          )}
          {parts.focus && (
            <Text maxLines={2}>
              <Text color="suggestion">◆ Now </Text>
              {parts.focus}
            </Text>
          )}
        </Box>
      );
    },
  );

  on(
    'ui.render',
    { component: 'AssistantMessage', props: { text: CONDENSED_LINE_PATTERN } },
    ($, e, next) => {
      const gist = condensedGist(e.props.text);
      if (gist === undefined) return next(e);

      const { Text } = $.ui.resolve(e);

      return <Text dimColor maxLines={2}>{`≈ ${gist}`}</Text>;
    },
  );

  on(
    'ui.render',
    { component: 'UserMessage', props: { text: CONDENSED_LINE_PATTERN } },
    ($, e, next) => {
      const gist = condensedGist(e.props.text);
      if (gist === undefined || e.props.isExpanded) return next(e);

      const { Text } = $.ui.resolve(e);

      return <Text dimColor maxLines={2}>{`≈ You: ${gist}`}</Text>;
    },
  );
};
