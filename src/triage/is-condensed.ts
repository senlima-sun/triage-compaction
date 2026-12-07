import type { Condensed, Label } from './types';

export const isCondensed = (label: Label | undefined): label is Condensed =>
  typeof label === 'object' && 'gist' in label;
