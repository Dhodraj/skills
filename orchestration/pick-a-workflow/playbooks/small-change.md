# Small change

**Entry.** Nothing is unknown: the behaviour, the approach and the files to touch are all known before you start. This covers any such change, UI or not; the UI steps apply only when the change has UI. There is no planning step and no ticket.

Name the files you expect to touch before the first edit. If you cannot list them, route to `new-build`.

## Steps

1. `find-a-component`. Skip if there is no UI.
2. `tdd`: one targeted test for the change. Skip for a trivial change.
3. `ego-browser`: restart the server and take one screenshot of the change. Skip if there is no UI.
4. Search the repo for every name, number and decision ID the change makes wrong, and fix each hit.
5. `commit`.

## Exit check

- The targeted test passes, or a screenshot after a restart shows the change, or, for a trivial change, the project's checks pass on the diff.
- The diff touches only the files you named at the start, and the files the search in step 4 found.

## Route back

- You hit an open question about what the change should do: route to `new-feature`.
- You hit an open question about how to build it: route to `new-build`.
- A test or check fails for a reason you cannot name: route to `bug-fix`.
- The change depends on tool or vendor behaviour that turns out different from what you assumed: route to `tool-setup`.
- The diff needs files you did not name at the start, other than the hits of step 4: route again.
