import { collectToolCalls } from '../../vendor/fast-jev/src/state';
import type { JevAnswer, JevAsker, Message } from '../../vendor/fast-jev/src/types';

const KEEP: JevAnswer = { type: 'noul', noul: 1 };

/**
 * Answers "keep" for the calls of an episode that triage kept whole and sends Jev only the rest,
 * so Jev never cuts part of such an episode. Question names are `call_<id>` and `result_<id>`.
 */
export function heldAsker(
  asker: JevAsker,
  messages: readonly Message[],
  heldCalls: ReadonlySet<string>,
): JevAsker {
  const held = new Set(
    collectToolCalls(messages, 0)
      .filter((call) => heldCalls.has(call.tool_use_id))
      .map((call) => call.id),
  );
  const isHeld = (name: string) => held.has(name.slice(name.indexOf('_') + 1));

  return {
    async ask(state, questions) {
      const names = Object.keys(questions);
      const kept = Object.fromEntries(names.filter(isHeld).map((name) => [name, KEEP]));
      const asked = Object.fromEntries(Object.entries(questions).filter(([name]) => !isHeld(name)));

      if (Object.keys(asked).length === 0) return { answers: kept };

      const response = await asker.ask(state, asked);

      return { ...response, answers: { ...response.answers, ...kept } };
    },
  };
}
