# triage-compaction

A Claude Code plugin that compacts a long session without a summary. What it keeps stays word for word.

## Codex

Use Node.js 22 or later and a Codex CLI with plugin hooks. From the repository root run:

```sh
codex plugin marketplace add "$PWD"
codex plugin add triage-compaction@triage-local
```

Start a new session and review the three hooks in `/hooks` or **Settings → Hooks**. Codex keeps its own compactor. Stop and PreCompact read the available local transcript, grouping each user turn and subsequent assistant answers and tool outputs into one episode. SessionStart after compaction supplies excerpts of the first and latest user prompts, the last answer and five recent episode titles. Ask Codex to use `recall` with `episode: "ep-1"` or a 1-based `start` and inclusive `end`. Recall requires a thread UUID from Codex. The Claude model classifier and status band are Claude-only.

Archives contain plaintext prompts, answers, tool inputs and outputs, potentially including secrets. They persist until manually removed under `$CODEX_HOME/triage-compaction/` (default `~/.codex/triage-compaction/`). Missing transcripts limit recovery. Images and model reasoning are excluded.

Setting `TYPESAFE_API_KEY` in the Codex process enables Jev during PreCompact. TypeSafe receives the first 800 and latest 1,200 prompt characters, plus names, input excerpts (400 characters each) and output lengths for up to 20 recent tools. Prompts and inputs can contain secrets. Tool output bodies stay local. Up to three chosen results contribute 500 characters each. Leave the key unset for local-only operation. A failed request falls back to local recovery.

Test with `node --test --experimental-test-coverage codex/*.test.mjs`. Uninstall with `codex plugin remove triage-compaction@triage-local` and `codex plugin marketplace remove triage-local`. This leaves archives in place.

## How it works in Claude Code

Once the context passes a third of `compactAtPercent`, a small model labels the new messages of the main conversation after each turn. It waits until at least four new messages or 12,000 characters are waiting, unless a compaction is about to start. Short sessions that never get near compaction are never labeled. Each message gets one label: noise, keep, condense, or part of an episode. Noise is an assistant message with no information, such as "ok" or "Let me look at the file". A user message is never noise, because a bare "ok" can approve a plan. Condense is a long text-only message whose point fits in one line, such as the user venting after a mistake or the assistant going back and forth before a conclusion. The model writes a one-line gist that keeps every instruction, correction, constraint, conclusion and concrete value, for example `(frustrated) answered without reading the file; always read the file first`. The plugin keeps the message instead when the gist is not shorter than half the text, when the message has tool calls or results, when it carries a pasted image (`[Image #1]`), or when it is longer than what triage sees. An episode is one short thread of work, such as a bug that got fixed. When an episode is finished, the model marks it resolved and writes a one-line outcome. User instructions and decisions are always keep. Subagent turns are not labeled. The triage model is `sonnet` by default, at `medium` effort. When a reply does not parse or labels nothing, the plugin halves the batch and asks again, up to three times in all. Messages it still cannot label stay word for word. A `/compact` labels the pending messages first, whatever the context size.

The triage model also tracks two things about the session. The goal is what the whole conversation is trying to achieve. It changes only when you change it. The focus is the one thing being worked on now. Each triage call sees the current goal and focus and updates them.

The plugin records times, because Claude Code gives messages no timestamp. It stamps each message when triage first sees it, each episode when it opens and when it is resolved, and the focus when it changes. The triage model sees these times and uses them to find the focus now. The fold line and the state line show them as `MM-DD HH:mm` in local time.

At compaction, the plugin works in two steps.

1. Triage. It drops the noise. It folds each resolved episode into one line, `[ep-4 resolved 11-19 14:20] <title> → <outcome> (original: recall ep-4)`. It replaces each condensed message, in the same place and with the same role, by `[condensed 11-19 14:03] <gist> (original: recall c-1a2b3c4d)`. The id comes from the message itself, so it stays the same across compactions. The end of each line tells the model how to get the archived original back with the `recall` tool. It writes everything it removes to an archive on disk first. Triage never labels a condensed line again.
2. Jev. TypeSafe Jev looks at each remaining tool call and its result. It decides to keep both, to keep the call and cut the result to a short head, or to drop both.

All other messages stay as they were. There is no summary. The newest messages (`preserveRecentMessages`) are never touched.

After triage, the plugin puts one state line right before the newest messages: `[session state 11-19 15:02] Goal: <goal> | Focus now (since 11-19 14:50): <focus>`. The first time is the compaction time. It replaces the state line of an earlier compaction, so there is only one. Triage does not label it and no step drops it. Jev gets the goal and focus as its `goal`, unless you set `goal` yourself. Without a goal or focus, Jev uses the last three user prompts.

When the total reduction is below `minReductionRatio`, the plugin hands over to the built-in summary instead. The goal and focus are added to the summary instructions.

## Auto-compaction

When the context reaches `compactAtPercent` (60% by default), the plugin starts a compaction at the end of the turn. It waits up to 5 seconds for a running triage to finish first.

## What you see

After a compaction the transcript shows one sentence, for example `Compacted: 82% smaller, 412 → 96 messages. Folded 6 finished episodes, removed 120 old tool calls.` It also names a step that did not run, and why. The per-tool Jev decisions and the full figures go to the debug log only (`claude --debug`).

The lines that stay in the transcript are drawn short: `✓ ep-4 <title> → <outcome>` on one row for a folded episode, `◆ Goal` and `◆ Now` for the state line, and `≈ <gist>` for a condensed message. This changes the drawing only. The model still reads the full lines described above.

## The recall tool

The plugin gives the model a `recall` tool (`mcp__triage-compaction__recall`). It reads the archives back.

- `recall` with episode `ep-4` returns the original messages of that folded episode.
- `recall` with episode `noise` returns the noise that compaction dropped, oldest first.
- `recall` with episode `c-1a2b3c4d` returns the original text of the one condensed message whose line ends with that id.
- `recall` with episode `condensed` returns the original text of each condensed message, oldest first. Each original comes after its `[condensed …]` line.

## The band

A band above the prompt shows the triage counts, the context percentage, the last compaction and the cache hit rate. Press `▸ episodes` to list the episodes, open ones first, each with its id, time, title and outcome; `recall ep-N` reads one back. Press `▸ breakdown` to see the context by category. `/compaction` hides or shows the band.

## Notes

The first turn after a compaction writes the prompt cache again. A plugin cannot warm the cache ahead of that turn. The engine adds the session context again at the front of the next request, and a `$.model.fork` does not carry that context. Measured: with and without a fork, the next turn read only the system prompt and the tools from the cache.

## Requirements

- A TypeSafe API key for the Jev step. Set the `apiKey` option, or set `TYPESAFE_API_KEY` in your environment or in the `env` of your Claude Code settings. Without a key, the Jev step is skipped and only triage runs.

## Options

Set these when you enable the plugin, or later with `claude plugin configure triage-compaction@triage-compaction`.

| Option                   | Default      | What it does                                                                                       |
| ------------------------ | ------------ | -------------------------------------------------------------------------------------------------- |
| `apiKey`                 | unset        | TypeSafe API key. When unset, `TYPESAFE_API_KEY` is used.                                          |
| `keepThreshold`          | `0.5`        | Minimum Jev probability that a tool call or result is still needed. Below it, the item is removed. |
| `preserveRecentMessages` | `6`          | Number of newest messages that compaction never touches.                                           |
| `compactAtPercent`       | `60`         | Context percentage at which the plugin starts a compaction.                                        |
| `minReductionRatio`      | `0.25`       | Minimum reduction needed to replace the history. Below it, the built-in summary runs.              |
| `maxStateTokens`         | `25000`      | Token budget for the conversation state sent with each Jev request.                                |
| `maxRequestTokens`       | `30000`      | Token budget for state plus questions in one Jev request.                                          |
| `truncateHeadChars`      | `300`        | Characters of a tool result kept when Jev cuts it. `0` keeps only the note.                        |
| `model`                  | `jev-latest` | TypeSafe Jev model name.                                                                           |
| `goal`                   | unset        | Goal for Jev. Overrides the goal and focus from triage. Leave it unset to use them.                |
| `triageModel`            | `sonnet`     | Model that labels each turn's new messages.                                                        |

## Install

At the prompt of a Claude Code session:

```
/plugin marketplace add senlima-sun/triage-compaction
/plugin install triage-compaction@triage-compaction
```

From a shell:

```
claude plugin marketplace add senlima-sun/triage-compaction
claude plugin install triage-compaction@triage-compaction
```

## Your data

The archives are in `~/.claude/plugins/data/triage-compaction/<session id>/` (under `$CLAUDE_CONFIG_DIR` when it is set). Each folded episode is `ep-N.md`. Each compaction's noise is `noise-<time>.md`, and its condensed originals are `condensed-<time>.md`. The labels of each session are kept in the plugin's store for 14 days after the session last changed, for at most 50 sessions and 3 MiB. Messages are sent to the triage model through Claude Code and to the TypeSafe API for the Jev step.

To remove triage-compaction:

```
claude plugin uninstall triage-compaction@triage-compaction
claude plugin marketplace remove triage-compaction
rm -rf ~/.claude/plugins/data/triage-compaction
```

## Development

```
pnpm run check
pnpm run typecheck
claude plugin test .
claude plugin validate .
```

`pnpm run check` runs oxfmt and oxlint through `pnpm dlx` at pinned versions. `pnpm run typecheck` runs TypeScript the same way. The repo has no dependencies at all. `pnpm run fmt` formats the files.

The types of the Claude Code plugin API are not committed. Claude Code writes them to `.claude-plugin/types/` when an interactive session loads the plugin from this folder, for example `claude --plugin-dir .`. Run that once before `pnpm run typecheck`.

## Credits

The Jev step is vendored in `vendor/fast-jev` from [fast-jev-compaction](https://github.com/tamaratran/fast-jev-compaction) by [@tamaratran](https://github.com/tamaratran), under the MIT License. See [vendor/fast-jev/LICENSE](vendor/fast-jev/LICENSE).

## License

MIT, see [LICENSE](LICENSE).
