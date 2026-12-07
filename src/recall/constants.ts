import type { ToolSpec } from 'claude-code';

export const RECALL_TOOL = 'mcp__triage-compaction__recall';

export const STAMPED_RECALL_MAX_CHARS = 200_000;

export const RECALL_SPEC: ToolSpec = {
  name: 'recall',
  description: [
    'Returns the original messages that compaction removed from this conversation.',
    'A line like "[ep-4 resolved] <title> → <outcome>" stands in for a finished episode',
    'whose messages were folded away; when you need its details (commands, file paths,',
    'error text, tool output), call recall with episode "ep-4".',
    'episode "noise" returns the small talk and narration compaction deleted, oldest first.',
    'A line like "[condensed 11-19 14:03] <gist> (original: recall c-1a2b3c4d)" stands in for one long',
    'message that was cut to its gist; episode "c-1a2b3c4d" returns the original text of that one',
    'message. episode "condensed" returns the original text of every such line, oldest first,',
    'each under its own line.',
  ].join(' '),
  inputSchema: {
    type: 'object',
    properties: {
      episode: {
        type: 'string',
        description:
          'An episode id from a "[ep-N resolved]" line, such as "ep-4", a condensed id from a "[condensed]" line, such as "c-1a2b3c4d", or "noise", or "condensed".',
      },
    },
    required: ['episode'],
  },
};
