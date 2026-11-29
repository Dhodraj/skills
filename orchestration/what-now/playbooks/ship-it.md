# Ship it

**Entry.** The change is built and its checks pass, and the only work left is to release it: release notes, a deploy, or a rollout. A change that is not built yet routes its build first.

## Steps

1. Name what ships: the commits or PRs, the target environment, and the deploy command or pipeline. Read them from the project's deploy docs, CI config or scripts. When a merge deploys on its own, the merge is the deploy, and step 5 applies to it.
2. Write the rollback plan before the deploy: the step that undoes this release, and the signal that triggers it. Check that the step can run, such as the previous version still being deployable.
3. Release notes in the form the project keeps. Skip if the project keeps none.
4. `pr` for the release PR. Skip if the release has no PR.
5. Deploy after the user confirms. Where the project has a canary, deploy there first, watch its signal for the time the project sets, then deploy the rest.
6. Check after the deploy, with `principle-prove-it-works`: read the live version and the health signal from the running system, and check the changed surface with `ego-browser` where it has a page.

## Exit check

- The rollback step and its trigger were written down before the deploy.
- The live system reports the new version, read back from it.
- The health signal, read from the running system after the deploy, is healthy, and its output is in your reply.

## Route back

- The change is not built, or a check fails: route again for the build or the bug.
- After the deploy, the signal shows harm to users: run the rollback plan after the user confirms, and route to `put-it-out`.
- The deploy relies on platform behaviour that nobody has checked: run `poke-it-first` for that fact, then come back here.
