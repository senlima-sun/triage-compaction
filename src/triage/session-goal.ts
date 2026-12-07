import type { SessionState } from './types';

export function sessionGoal({ goal, focus }: SessionState): string {
  return [goal && `Conversation goal: ${goal}.`, focus && `Current focus: ${focus}.`]
    .filter(Boolean)
    .join(' ');
}
