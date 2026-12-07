import type { PluginOptions } from 'claude-code';

import { resolveHookConfig } from './resolve-hook-config';
import type { HookConfig } from './types';

let current = resolveHookConfig({});

export const configure = (options: PluginOptions): void => {
  current = resolveHookConfig(options);
};

export const currentConfig = (): HookConfig => current;
