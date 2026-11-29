# Move house

**Entry.** The change moves or reshapes data that is in use, or moves a running system onto another store, schema, service, or database or platform version.

`implement` ends with `code-review`, which reads the repo's tracker setup: see the tracker line in `pin-it-down.md`.

## Steps

1. `how` over the data. Then list every reader and writer with `trail callers` or `rg`, and check each at its file and line.
2. Plan the cutover as steps that each can be undone, such as expand, copy, switch, then contract. Write the undo for each step. Use `architect` only when the target schema or module shape is still open. `grill-the-implementation` when the order, the downtime or the failure handling is still open.
3. `to-adr`. Skip unless the choice is structural.
4. Write the data checks before the migration: counts, checksums, sample comparisons and constraints that prove the move kept the data.
5. `implement` with `tdd`, and with `principle-make-operations-idempotent`: each step can run twice, or resume after it stops halfway. It ends with `code-review`.
6. Dry run on a copy, such as a staging database or a container. Use a copy of production data only after the user confirms. Run each step forward and back, run the data checks after each, and record how long each step takes.
7. `commit`, then `pr`.
8. Cut over on the live system one step at a time, after the user confirms the steps in one question that names each step and its undo. Run the data checks after each step. Keep the old path until they pass.
9. Remove the old path only after the checks pass on the live system and the user confirms. Say in the question that this step has no undo.

## Exit check

- The dry run ran forward and back on a copy, and the data checks passed each time.
- Each cutover step has a written undo.
- After the live cutover, the data checks passed, read from the live system.
- The old path is gone, or it stays with the reason and the condition for removing it.

## Route back

- The target shape or behaviour is undecided: route to `pin-it-down`.
- The migration relies on tool or vendor behaviour that nobody has checked, such as a database version: run `poke-it-first` for that fact, then come back here.
- The dry run fails for a reason you cannot name: run `hunt-the-bug`, then come back here.
- No data in use moves, and only code changes: route to `find-the-shape`.
