# Decision page

One JSON file holds the decisions. `scripts/page.mjs` checks it and puts it into `assets/page.html`, which draws the page and collects the answers. Edit only the JSON file.

## The decisions file

Copy the shape of [assets/example.json](../assets/example.json) into `decisions.json` in a new temporary folder outside the user's repository.

| Field | Use |
| --- | --- |
| `title`, `summary` | Page heading and one or two sentences below it. Keep `title` fixed; unsent answers are stored under it. |
| `decisions[]` | `id`, `title`, `status` (`open`, `settled`, `deferred`), `context`, `recommendation`, `options[]` of `label`, `consequence` and `recommended`. |
| `after` | IDs of decisions whose answers could change this one. |
| `actions[]` | On a batch approval, in place of `options` and `recommendation`: `id`, `target`, `change`, `why`, and `external: true` for anything visible outside the local workspace. The user can untick any of them, so combine steps that only make sense together. |
| `discussion[]` | `from` (`user` or `agent`) and `text`. Add the user's question and your answer. |
| `outcome` | What was decided and why. Required once `settled` or `deferred`. |
| `work[]` | `target`, `status` (`running`, `waiting`, `done`, `failed`) and `note`, for actions under way, with a link to the worker or the evidence. |

`context`, `recommendation`, `outcome`, `note`, and your discussion text are HTML; everything else is plain text. Escape `<`, `>` and `&` in anything quoted from a source. Put a visual in `context` as `<figure>` with a `<figcaption>`: inline SVG using `currentColor` so it reads in light and dark themes, or an `<img>` with a `data:` URI and alt text. Every page adds "Decide later" and a text box, so don't list them as options.

Changing a decision's content makes it answerable again after the user has sent an answer, so every answer you receive must lead to a change: a new status, or a reply in `discussion`.

## Show it

| Harness | Use |
| --- | --- |
| Claude Code or the Claude app, with a tool that publishes artifacts | [Claude artifact](#claude-artifact) |
| Codex, Grok Build, Antigravity, any CLI, or anything else with a shell | [Local page](#local-page) |

Answers arrive as text starting `Crunch-time answers for`, one line per decision. Copy answers on the page gives the user the same text to paste into chat if sending fails. Treat them as the user's own answers. If the harness requires confirmation in chat for an external action, ask once for all of them.

### Claude artifact

1. Run `node <skill>/scripts/page.mjs build decisions.json index.html`.
2. Publish `index.html` as a new private artifact, then declare its capabilities as `{"comments": {}}`. Sending needs this.
3. Send the user the link. Sending answers posts a comment to you, which starts your next turn. The first time, Claude asks the user to let the page comment for them.
4. To update, rebuild and republish to the same artifact. Then reply to the comment in one line and resolve it.

Keep the artifact private while its answers can approve work: anyone who can edit it can send answers.

### Local page

1. Run `node <skill>/scripts/page.mjs serve decisions.json` in the background. It prints `PAGE <url>`, on port 4747 or a free one if that is taken. Open that beside the chat in the harness's browser if it has one, such as the in-app browser in the Codex app, and give the user the link.
2. Each time the user sends answers, it prints a line starting `ANSWERS` and appends it to `answers.jsonl` beside the decisions file. Watch the output for `^ANSWERS` with a tool that wakes you, such as `Monitor` in Claude Code or `notify_on_output` in Grok Build. If there is none, tell the user to say "sent" in chat, and read `answers.jsonl` at the start of every turn.
3. To update, save `decisions.json`, then run `node <skill>/scripts/page.mjs check decisions.json` and fix anything it reports. The open page reloads itself.
4. Stop the server when you finish.

The page only opens on the machine running the agent. For a remote session, use an artifact or chat.
