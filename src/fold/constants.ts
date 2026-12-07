export const NOISE_ARCHIVE = 'noise';

export const ARCHIVE_ENTRY_SEPARATOR = '\n\n';

export const EPISODE_FILE_PATTERN = /^ep-(\d+)\.md$/;

export const NOISE_FILE_PATTERN = /^noise-(\d+)\.md$/;

export const CONDENSED_ARCHIVE = 'condensed';

export const CONDENSED_FILE_PATTERN = /^condensed-(\d+)\.md$/;

export const CONDENSED_ENTRY_START = /^(?==== c-[0-9a-z]+ ===$)/m;

export const STAMPED_ARCHIVES: Record<string, RegExp> = {
  [NOISE_ARCHIVE]: NOISE_FILE_PATTERN,
  [CONDENSED_ARCHIVE]: CONDENSED_FILE_PATTERN,
};
