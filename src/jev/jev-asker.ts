import { buildJevRequest, parseJevResponse } from '../../vendor/fast-jev/src/request';
import type { JevAsker } from '../../vendor/fast-jev/src/types';
import type { HookFetch } from './types';

export function jevAsker(fetchFn: HookFetch, apiKey: string, model: string): JevAsker {
  return {
    async ask(state, questions) {
      const request = buildJevRequest({ apiKey, model }, state, questions);

      const response = await fetchFn(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
      });

      return parseJevResponse(response.status, response.ok, response.text);
    },
  };
}
