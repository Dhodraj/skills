# Find the shape

**Entry.** The behaviour is decided, but the approach, structure or data shape is still open. A refactor, where the structure changes and the behaviour must not, takes the refactor steps below instead.

`implement` ends with `code-review`, which reads the repo's tracker setup: see the tracker line in `pin-it-down.md`.

## Steps

1. `how` over the subsystem the change touches.
2. `architect`: sketch the types, signatures and module structure, with `principle-model-the-domain` and `principle-type-system-discipline`. Skip if the change stays inside one function.
3. `grill-the-implementation`. Skip if no integration, storage, auth or failure question is open.
4. `to-adr`. Skip unless the choice is structural.
5. `tear-it-apart` on the design or ADR: offer it in one line and run it only if the user says yes. Skip unless the design is contested.
6. `implement` with `tdd`; it ends with `code-review`. Use `arena` instead when several shapes are valid; it runs workers in parallel, so offer it in one line and run it only if the user says yes. When the build is hard only because of the current structure, run the refactor steps below first, then build on the new structure.
7. `interrogate` on the diff. Skip unless the design is contested.
8. `ego-browser`: check the change on the surface a user reaches, after a server restart. Skip if there is no UI.
9. `commit`, then `pr`.

## Refactor steps

Follow `poteto-mode/playbooks/refactoring.md` in the installed skills folder (`~/.claude/skills` in Claude Code, `~/.agents/skills` in Codex), and start each principle skill it names. Four changes: pick a sub-agent's model with `who-builds`, commit with `commit`, in place of its Opening a PR step run `pr` after the user confirms, and do not put the `Read <path>/worker.md` line in a sub-agent's kickoff; write the brief with `who-builds`. Where it sends large or cross-cutting work to `figure-it-out`, offer that in one line and run it only if the user says yes.

## Exit check

- A structural decision is recorded where the project keeps decisions.
- The tests pass.
- For data or shared risk, a script proved the one fact the change is safe because of.
- For a refactor, the pin passed before and after the move.

## Route back

- The behaviour turns out undecided: route to `pin-it-down`.
- The approach rests on how an outside tool or vendor behaves, and nobody has checked: run `poke-it-first` for that fact, then come back here.
- The approach is obvious once read, and the change is small: route to `just-do-it`.
- A refactor uncovers a bug or a missing feature: finish the structural change against the pin, then route the bug or feature on its own.
