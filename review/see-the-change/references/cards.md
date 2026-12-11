# Cards

| # | Card | Question | Look at |
|---|---|---|---|
| 1 | Behaviour and interface | What does a user or caller see differently? | Decision rules in words; routes, flags, exports, outputs, errors; `--help` or schema dump on both sides |
| 2 | Reach | Where else does it run, and what did it miss? | Callers; other entry points to the same write; run kinds and platforms; missed partners; new code nothing calls or reads |
| 3 | Reuse | Does the repo already do this? | `git grep` at HEAD for the same callee, literal, fields or rule |
| 4 | External assumptions | What does it assume about tools, libraries, config formats? | New calls, flags, dependencies, config keys, each checked against `--help`, source or schema |
| 5 | Data and stored state | Do stored data, schema and layout still fit? | Migrations and numbering; schema diff; readers of stored data; moved paths still referenced |
| 6 | Security | Which inputs and guards changed; do they fail closed? | New inputs and validators; auth, CORS, CSP; secrets by name; guards on empty and malformed input |
| 7 | Operations | What runs, sends, retries or waits; what happens on a rerun? | Timeouts, limits, schedules, sends and once-only guards, retries, CI values |
| 8 | Tests | What do tests prove, and what did they stop proving? | Each behaviour change beside its test or "untested"; deleted tests; weakened assertions; result per check |
| 9 | Requirements and scope | Does it do what was asked, and only that? | Each requirement beside the code that meets it or "not found"; unrequested changes; commits copied from another branch (`git patch-id --stable`). No requirement: say so, check scope only |
| 10 | Claims | Do message, comments and docs match the code? | Each claim beside its hunk; docs naming what the diff removed or renamed |
| 11 | House rules and accessibility | Does it follow the repo's rules and reach every user? | the repo's agent and style files, such as `CLAUDE.md`, `AGENTS.md`, cited by file:line; accessibility tree of changed screens |

## Marks

| Change | Mark | Colour |
|---|---|---|
| Added | `+ Added` | green |
| Removed | `− Removed` | red, dashed outline, struck text |
| Modified | `~ Modified` | amber, old struck then new |
| Moved | `→ Moved` | violet |

Card stays neutral; only changed values carry colour. Fold unchanged items into "N unchanged". Fold 12 or more files added, removed or moved together into one line per folder.
