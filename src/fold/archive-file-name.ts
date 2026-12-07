import { STAMPED_ARCHIVES } from './constants';
import type { ArchiveName } from './types';

export const archiveFileName = (name: ArchiveName, stamp: number): string =>
  name in STAMPED_ARCHIVES ? `${name}-${stamp}.md` : `${name}.md`;
