# Codex adapter

## Model

| `who-builds` row | Model | Effort |
|---|---|---|
| opus | `gpt-6.2-astra` | `high` |
| sonnet | `gpt-6.2-sol` | `high` |
| haiku | `gpt-6-luna` | `medium` |

When a model retires, check the slugs against `~/.codex/models_cache.json`.

## Tickets in another repository

Use a clone in the folder for the account that owns the target repository. Run `git-whoami` in that clone and confirm the identity matches the owner. From the clone root, create the worktree and run the start command below so both git `--add-dir` paths point into that clone.

## Start command

The worker has network access, which the user chose. With network on, it can also reach the Herdr Core socket, and through it run commands outside its sandbox, so treat it as an unsandboxed worker.

```bash
hc run --bg --name codex-NN --cwd "$PWD/.claude/worktrees/codex-NN" -- \
  env CLAUDE_CONTEXT_HANDOFF=off \
  codex -m <model> -c model_reasoning_effort=<effort> \
  -s workspace-write -a never \
  -c sandbox_workspace_write.network_access=true \
  --add-dir "$(git rev-parse --path-format=absolute --git-common-dir)" \
  --add-dir "$(git rev-parse --path-format=absolute --git-common-dir)/worktrees/codex-NN" \
  --add-dir "<absolute RUN>"
```

`CLAUDE_CONTEXT_HANDOFF=off` stops the context-full Stop hook, which would ask the worker to start another agent.

The sandbox keeps `.git` read-only, and the worktree's own git folder too, unless each is added. Both are what let Codex commit.

## Session ID

The UUID at the end of the file name that this prints:

```bash
rg -l --fixed-strings "<worktree path>" ~/.codex/sessions/$(date +%Y/%m/%d)
```

## Known failures

- "access token could not be refreshed" → once no other Codex worker is mid-turn, run `codex app-server daemon restart`, close that worker, and start a fresh one.
- A commit fails with "Operation not permitted" under `.git` → check that both git folders were added. If they were, stop passing tickets to Codex and tell the user.
- A startup dialog says a model retires → do not answer it. Close the worker, start it again with the successor model in `-m`, and tell the user so the model table gets updated.
- A startup dialog offers "Review hooks", "Trust all and continue" and "Continue without trusting" → check the worker's worktree for a `.codex/` folder. With none, trust all: `hc keys <t> enter` opens "Review hooks", `hc keys <t> t` trusts all, and `hc keys <t> esc` closes it. The hooks then come only from this system's installer, which the user trusts. `hc send <t> 2` does not pick option 2. With one, close the worker and tell the user. Never press `3`. Codex still runs plugin hooks with an older approval, and each changed one fails.
