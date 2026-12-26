const FOLD_LINE = /^\[(ep-\d+) resolved[^\]]*\] (.*)$/s;
const CONDENSED_LINE = /^\[condensed[^\]]*\] (.*)$/s;
const STATE_LINE =
  /^\[session state[^\]]*\] (?:Goal: (.*?))?(?: \| )?(?:Focus now(?: \(since [^)]*\))?: (.*))?$/s;

/** The pointer for the model at the end of a line, in the wording of any version. */
const RECALL_POINTER = /\s*[(（][^()（）]*recall [\w-]+[)）]$/;

const withoutPointer = (text: string): string => text.replace(RECALL_POINTER, '');

export function foldLineParts(text: string) {
  const [, id, body] = FOLD_LINE.exec(text) ?? [];
  if (id === undefined || body === undefined) return undefined;

  const [title = '', ...outcome] = withoutPointer(body).split(' → ');

  return { id, title, outcome: outcome.join(' → ') };
}

export function condensedGist(text: string): string | undefined {
  const body = CONDENSED_LINE.exec(text)?.[1];

  return body === undefined ? undefined : withoutPointer(body);
}

export function stateLineParts(text: string) {
  const match = STATE_LINE.exec(text);

  return match ? { goal: match[1], focus: match[2] } : undefined;
}
