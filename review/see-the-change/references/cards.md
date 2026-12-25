# Cards

| # | Card | Question | Look at | Picture |
|---|---|---|---|---|
| 1 | Behaviour and interface | What does a user or caller see differently? | Decision rules in words; routes, flags, exports, outputs, errors; `--help` or schema dump on both sides. Fold structure-only hunks into one line. For one rule repeated across many files, show the rule, one example and the files that differ | Flow (`flow`): what starts it, the steps, what comes out |
| 2 | Reach | Where else does it run, and what did it miss? | Callers; other entry points to the same write; run kinds and platforms; usual partners left untouched (label them "usual partner · untouched"); new code nothing calls or reads | Ripple (`flow`): changed file first, what depends on it beside |
| 3 | Design and complexity | Is the shape of the code better or worse? | Interface width; new dependency edges; the same knowledge in two places; new special-case branches; layers skipped; more machinery than the task needs; recorded architecture decisions it touches | Module and dependency graph (`flow`) |
| 4 | Reuse | Does the repo already do this? | `git grep` at HEAD for the same callee, literal, fields or rule; copies that must now change together | New code beside the existing copy (`compare`) |
| 5 | External assumptions | What does it assume about tools, libraries, config formats? | New calls, flags, dependencies, config keys, each checked against `--help`, source or schema | What it assumes beside what is true (`compare` or `listing`) |
| 6 | Data and stored state | Do stored data, schema and layout still fit? | Migrations and numbering; schema diff; for each changed field, whether new code reads old data and old code reads new data; moved paths still referenced | Table cards with their fields (`listing`) |
| 7 | Security | Which inputs and guards changed; do they fail closed? | New inputs and validators; flows that cross a trust boundary; the rights the code runs with; auth, CORS, CSP; secrets by name; guards on empty and malformed input | Trust boundaries with the flows across them (`boundary`) |
| 8 | Operations | What runs, sends, retries or waits; what happens on a rerun? | Each new call to another service with its timeout and its behaviour when that service is down; schedules, sends and once-only guards; retries; concurrency; work that grows with data size; CI values | Timeline of what runs and waits (`timeline`) |
| 9 | Tests | What do tests prove, and what did they stop proving? | Each behaviour change beside its test or "untested"; changed code that had no test before; deleted tests; weakened assertions; result per check | Grid: behaviour × before and after (`matrix`) |
| 10 | Requirements and scope | Does it do what was asked, and only that? | Each requirement beside the code that meets it or "not found"; unrequested changes; test or sample data left in shipped files; commits copied from another branch (`git patch-id --stable`). No requirement: say so, check scope only | Requirement beside code (`compare`) |
| 11 | Claims | Do message, comments and docs match the code? | Each claim beside its hunk; docs naming what the diff removed or renamed | Claim beside code (`compare`) |
| 12 | House rules and accessibility | Does it follow the repo's rules and reach every user? | The repo's agent and style files, such as `CLAUDE.md`, `AGENTS.md`, cited by file:line; the repo's automated architecture checks and their result; accessibility tree of changed screens | List of rules, each met or broken (`listing`) |

## Before and after

- Draw a Before panel and an After panel side by side. Use the same layout, so each part sits in the same place in both.
- A picture with more than about 30 items and only a few changes gets one panel instead. Mark the changes and fold the Before panel under it in a closed "Show before".
- Cards 10 and 11 compare two things, not two versions: draw them side by side.
- A card with no natural Before, such as a new file or a new assumption, uses one panel.
- The Tests grid already has Before and After columns.
- The small label above a box is the `kind` slot of a flow or boundary node. It says what the box is to a reader new to the product, such as "screen" or "the person sees". Never put a code role there, such as "event", "caller", "route" or "shown as". Leave it empty when the title already says it.

## Marks

| Change | Mark | Colour |
|---|---|---|
| Added | `+ Added` | green |
| Removed | `− Removed` | red, dashed outline, struck text |
| Modified | `~ Modified` | amber; title written as old → new |
| Moved | `→ Moved` | violet |

The card stays neutral; only changed values carry colour. Fold unchanged items into "N unchanged". Fold 12 or more files added, removed or moved together into one line per folder.
