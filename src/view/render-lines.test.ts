import { expect, test } from 'claude-code/testing';
import type { TestBody } from 'claude-code/testing';

const foldLine =
  '[ep-4 resolved 12-26 02:16] Fix auth test → expiry <= to < → merged (original: recall ep-4)';

for (const surface of ['terminal', 'desktop'] as const) {
  const drawn = async ($: Parameters<TestBody>[0], text: string) => {
    const ui = await $.ui.mount({
      plugin: 'triage-compaction',
      surface,
      component: 'AssistantMessage',
      props: { text, isFirstOfReply: true },
    });

    return (await ui.findAll({ type: 'Text' })).map((element) => element.text);
  };

  test(`a fold line is one short row on ${surface}`, async ($) => {
    expect((await drawn($, foldLine))[0]).toBe('✓ ep-4 Fix auth test → expiry <= to < → merged');
  });

  test(`the state line shows the goal and the focus on their own rows on ${surface}`, async ($) => {
    const texts = await drawn(
      $,
      '[session state 12-26 03:02] Goal: Ship the auth fix | Focus now (since 12-26 02:25): read src/auth.ts',
    );

    expect(texts).toContain('◆ Goal Ship the auth fix');
    expect(texts).toContain('◆ Now read src/auth.ts');
  });

  test(`a state line with only a focus draws no goal on ${surface}`, async ($) => {
    const texts = await drawn($, '[session state 12-26 03:02] Focus now: read src/auth.ts');

    expect(texts).toContain('◆ Now read src/auth.ts');
    expect(texts.some((text) => text.includes('Goal'))).toBe(false);
  });

  test(`a condensed user message shows the gist on ${surface}`, async ($) => {
    const ui = await $.ui.mount({
      plugin: 'triage-compaction',
      surface,
      component: 'UserMessage',
      props: {
        text: '[condensed 12-26 03:02] always read the file first（原文：recall c-1a2b3c4d）',
        origin: { kind: 'composer' },
        isExpanded: false,
      },
    });
    const texts = (await ui.findAll({ type: 'Text' })).map((element) => element.text);

    expect(texts).toContain('≈ You: always read the file first');
  });
}
