import type { Fingerprint } from './types';

export const condensedId = (print: Fingerprint): string => `c-${print.slice(0, 8)}`;
