# orchestration

Skills that keep long or parallel agent work on track.

## Model-invoked

A model-invoked skill starts on its own when the work matches its description.
You can also name it.

- `split-the-work` moved to the colony plugin,
  [Dhodraj/colony](https://github.com/Dhodraj/colony), as `colony:split-the-work`.
- [`remember-my-words`](remember-my-words/SKILL.md): keep every constraint the
  user stated in a file that later turns read, through long runs and
  compaction.
- [`grill-the-implementation`](grill-the-implementation/SKILL.md): grill the
  technical implementation details of an agreed plan, such as how systems
  talk, where data lives and what happens on failure, and write the decisions
  down before the tickets. It runs `grilling` for the interview itself.
- [`who-builds`](who-builds/SKILL.md): pick opus, sonnet or haiku for each
  sub-agent, write its brief for that model, and have opus review the result.
- [`keep-a-wiki`](keep-a-wiki/SKILL.md): keep a repo's history in
  `docs/wiki/`, an index plus one dated page per topic, through ingest, query
  and lint. It writes only in a repo that already has `docs/wiki/index.md`.
- [`pass-the-ticket`](pass-the-ticket/SKILL.md): pass implementation tickets
  to another agent CLI in Herdr Core terminals, each in its own worktree.
  Review and merge its work as for a Claude worker. One adapter per agent:
  Codex commits its work, and for Antigravity (`agy`) the Master commits.

- [`what-now`](what-now/SKILL.md): before a change or a code question
  starts, pick one of eleven playbooks. It routes by what is still unknown, or by
  work that changes the order of steps. The playbooks are put it out (an
  outage), ship it (a release), fix the words (docs and messages), hunt the bug (a bug
  whose cause is unknown), pin it down (a new feature), move house (a
  migration), find the shape (a new build or refactor), poke it first (unchecked
  tool behaviour), just do it (a small change), just ask (a question) and dig it up
  (research). Each
  one is a chain of existing skills with an exit check.

## User-invoked

- [`dhodraj-mode`](dhodraj-mode/SKILL.md): the user's working style. Run it
  as `/dhodraj-mode`; `what-now` also reads it before it routes.

## Needs

- `grill-the-implementation` uses `grilling`, `domain-modeling` and
  `to-tickets` from [mstack](https://github.com/Dhodraj/mstack).
- `who-builds` uses `writing-for-agents` from mstack.

If a needed skill is missing, the calling skill does that step itself, tells
you which skill was missing, and installs nothing.
