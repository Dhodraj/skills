# Question

**Entry.** The user asks how, why, whether, or which option, and asks for no change.

Change no file in the repo.

## Steps

1. `trail ask "<question>" --source` where the repo has a trail map. `how` when that does not settle it.
2. `why`: for a question about motivation, history or a regression. Skip otherwise.
3. `research`. Skip unless the answer needs outside sources. It writes its findings to a file: ask the user where that file goes, and keep it out of the repo unless they choose the repo.
4. `recall`. Skip unless the question is about earlier sessions.
5. Reply with the answer first. Say whether each claim the answer rests on was measured, read or inferred.

## Exit check

- Each claim the answer rests on cites a file and line, a command and its output, or a URL that was read.
- `git status` shows no file changed.

## Route back

- The user asks for a change, or the answer shows a change is needed: route again, and carry what you found into the new playbook.
