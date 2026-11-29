# Pin it down

**Entry.** The behaviour is still undecided: what the user sees, what the rule is, or what counts as done.

`to-spec`, `to-tickets` and `code-review` read the repo's tracker setup. If the repo has none, run `setup-matt-pocock-skills` first and pick the local tracker, one file per ticket under `.scratch/<feature>/issues/`, unless the user names another. Its `## Agent skills` block edits the repo's `CLAUDE.md` or `AGENTS.md`, so run `check-the-instruction` before it writes.

## Steps

1. `grill-with-docs`: settle the behaviour by interview. ADRs it would write go through `to-adr`.
2. `prototype`: answer a question that needs a runnable answer, such as a state model or business rule. Skip if every question settles in conversation.
3. `design-the-ui` when the look is not approved, or `match-the-prototype` when an approved prototype draws the screen. Skip both if there is no UI.
4. `find-a-component`. Skip if there is no UI.
5. `to-spec`. Skip if the work fits one session.
6. `grill-the-implementation`, before the tickets are cut. Skip if nothing about how it is built is still open.
7. `to-tickets`. Skip if the work fits one session.
8. `implement` per ticket, or `implement-spec` for the whole spec. Both drive `tdd` and end with `code-review`. Keep steps 1 to 7 in one context. Start each ticket in fresh context: a fresh sub-agent whose brief names the ticket and its principles, or the user clears between tickets. When the user names colony or Herdr, or asks for one batch run across several sessions, run the tickets with `colony:split-the-work` instead; a batch for another agent CLI is `pass-the-ticket`.
9. `review-the-ui`. Skip if there is no UI.
10. `commit`, then `pr`.

## Exit check

- Each acceptance criterion in the spec, or in the agreed behaviour when there is no spec, has a test that passes.
- The user approved the behaviour.
- For UI, the screen was checked in a browser at the project's widths after a server restart.

## Route back

- The interview settles everything, and the change is small and fully known: route to `just-do-it`.
- The behaviour exists and is broken, and the cause is unknown: route to `hunt-the-bug`.
- The plan rests on how an outside tool or vendor behaves, and nobody has checked: run `poke-it-first` for that fact, then come back here.
