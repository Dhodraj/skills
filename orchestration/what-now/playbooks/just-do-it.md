# Just do it

**Entry.** Nothing is unknown: the behaviour, the approach and the files to touch are all known before you start. This covers any such change, UI or not; the UI steps apply only when the change has UI. There is no planning step and no ticket.

The `scope:` in the first todo item lists the files you expect to touch. If you cannot list them, route to `find-the-shape`. Then ask the risk questions again for those files. A new yes adds its steps.

## Steps

1. `find-a-component`. Skip if there is no UI. Apply `principle-subtract-before-you-add`: reuse what already does the job.
2. `tdd`: one targeted test for the change. Skip for a trivial change.
3. `ego-browser`: restart the server and take one screenshot of the change. Skip if there is no UI.
4. Search the repo for every name, number and decision ID the change makes wrong, and fix each hit.
5. `commit`.

When the change is to a machine setting or an account, not to repo files, skip steps 1 to 3 and step 5, and read the new state back from the machine or account. Step 4 still runs for any doc that describes that state.

## Exit check

- For a machine or account change: the state read back from the machine or account shows the change.
- For a repo change: the targeted test passes, or a screenshot after a restart shows the change, or, for a trivial change, the project's checks pass on the diff.
- The diff touches only the files in `scope:`, and the files the search in step 4 found.

## Route back

- You hit an open question about what the change should do: route to `pin-it-down`.
- You hit an open question about how to build it: route to `find-the-shape`.
- The change is hard only because of the current structure: make the structure change first with the refactor steps in `find-the-shape`, then come back for the small change.
- A test or check fails for a reason you cannot name: route to `hunt-the-bug`.
- The change depends on tool or vendor behaviour that turns out different from what you assumed: route to `poke-it-first`.
- The diff needs files outside `scope:`, other than the hits of step 4: route again.
