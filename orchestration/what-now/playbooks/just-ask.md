# Just ask

**Entry.** The user asks how, why, whether, or which option, asks for a PR review, or asks for a written report, audit or ledger of findings, and asks for no other change.

Change no file in the repo. A written report is the one exception: write it where the user names, and change no other file.

## Steps

1. `trail ask "<question>" --source` where the repo has a trail map. `how` when that does not settle it. Ask its explainer to cite a file and line for each claim, and check each citation before the reply.
2. `why`: for a question about motivation, history or a regression. Skip otherwise.
3. `research`. Skip unless the answer needs one outside lookup. For more, open `dig-it-up.md` instead. It writes its findings to a file: ask the user where that file goes, and keep it out of the repo unless they choose the repo.
4. `recall`. Skip unless the question is about earlier sessions.
5. Reply with the answer first. Say whether each claim the answer rests on was measured, read or inferred.

For a PR review: read the PR, run `code-review` on it, and report the findings in your reply. Posting them on the PR is a send: confirm with the user first. A merge is a change: route again, and a merge that deploys goes to `ship-it`.

For a written report, audit or ledger: write it where the user names, and run `node ~/.claude/scripts/writing-check.js` on it. When the user is away, keep working: record each open question in the report, and ask it with the question tool when the user is back.

## Exit check

- Each claim the answer rests on cites a file and line, a command and its output, or a URL that was read.
- `git status` shows no file changed, other than a written report where the user named.

## Route back

- The user asks for a change, or the answer shows a change is needed: route again, and carry what you found into the new playbook.
