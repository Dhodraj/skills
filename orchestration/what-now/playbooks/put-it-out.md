# Put it out

**Entry.** Something live is harmed now: a service is down or wrong for its users, data is being lost or corrupted, or a secret is exposed. The user, an alert or a log shows it happening now.

Restore first, diagnose later. Confirm each action on production or on a credential with the user in one question that names the action, how to undo it, and the live reads that check it, then act at once. With no answer, change nothing live, and put the proposed step in the incident note.

## Steps

1. Restore service with the smallest step that can be undone: roll back the last deploy, revert the change, turn off a flag, fail over, or revoke the key. Diagnose only as far as picking that step. When no such step exists, make the smallest fix forward.
2. Check the restore: read the signal that showed the harm again, from the live system. `ego-browser` where users saw it in a page.
3. Write the incident note: what was harmed, from when to when, what restored it, and how to undo the restore. Put it where the project keeps incident notes, or in your reply.
4. `hunt-the-bug` for the cause: open `playbooks/hunt-the-bug.md` and add its steps here, before step 5, with the incident note as its first input. A fix that replaces the restore step goes out through `playbooks/ship-it.md`.
5. Add the postmortem to the incident note: the timeline, the cause from `hunt-the-bug`, and the check that would have caught it sooner.

## Exit check

- The signal that showed the harm reads healthy, read back from the live system after the restore.
- The incident note names the harm, the times, the restore step and its undo.
- The `hunt-the-bug` exit check passed for the cause.
- The postmortem names the check that would have caught it, and where that check now lives or who decides on it.

## Route back

- Before step 1, the harm turns out to have stopped on its own, or it never reached a live system: route to `hunt-the-bug`.
