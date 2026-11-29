# Hunt the bug

**Entry.** Something is broken and the reason is not yet known.

## Steps

1. `diagnosing-bugs`: run every phase, with `principle-fix-root-causes`. First reproduce the bug on the surface where the user saw it; when that surface is a live system, reproduce on a copy of it, or confirm with the user before you act on the live one. The loop that goes red on this bug there is the completion criterion of its first phase; a faster loop counts once it goes red the same way.
2. `why`: in the hypothesis phase of `diagnosing-bugs`, when the bug appeared between two known states. Skip unless it is a regression.
3. `tdd`: in the fix phase of `diagnosing-bugs`, write the failing regression test before the fix, at the seam the loop found. Skip when that test would be expensive or integration-heavy; then the loop command is the proof.
4. `ego-browser`: check the fix on the surface where the user saw the bug, after a server restart. Skip if the bug has no UI.
5. `commit`.
6. `pr`. Skip if no PR is wanted.
7. `retro`: offer it in one line when a check could have caught this bug. Run it only if the user says yes.

## Exit check

- The loop command fails before the fix and passes after it, on the same surface.
- The output of both runs is in your reply.
- The hypothesis that turned out correct is in the commit message, or in your reply when nothing is committed.

## Route back

- The first look names the cause and the fix: route to `just-do-it`.
- The code works as built and the user wants it to work differently: route to `pin-it-down`.
- The fix needs a structural choice that is still open: route to `find-the-shape` with the diagnosis.
- The cause is an outside tool's behaviour that nobody has checked: run `poke-it-first` for that fact, then come back here.
