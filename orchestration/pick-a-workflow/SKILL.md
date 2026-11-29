---
name: pick-a-workflow
description: "Pick the workflow before a change or a code question starts: docs or wording only, a bug whose cause is unknown, behaviour still undecided, a build or refactor whose approach is open, a change resting on unchecked tool or vendor behaviour, a small fully known change, or a read-only question."
---

Route the work, then follow one playbook. If the user named a skill, a playbook or `poteto-mode`, run that instead. A worker started on a ticket or brief follows that ticket and skips this router.

## 1. Route

If the user asks only how, why, whether or which option, and asks for no change, open `playbooks/question.md`.

Otherwise answer each question below from the request, the code and a quick check. Where an answer is still a guess, that thing is unknown: answer yes. Ask in order; the first yes picks the playbook.

| # | Question | Yes opens |
|---|---|---|
| 1 | Does the change touch only documents, records, comments or wording, with no change in behaviour? A rule, skill, hook, prompt or setting is behaviour. | `playbooks/docs-only.md` |
| 2 | Is something broken, and is the reason not yet known? | `playbooks/bug-fix.md` |
| 3 | Is the behaviour still undecided: what the user sees, what the rule is, what counts as done? | `playbooks/new-feature.md` |
| 4 | Is the behaviour decided, but the approach, structure or data shape still open? A refactor that must keep behaviour lands here. | `playbooks/new-build.md` |
| 5 | Does the change rest on how an outside tool, vendor, platform or machine behaves, and has nobody checked that yet? | `playbooks/tool-setup.md` |
| 6 | None of the above. | `playbooks/small-change.md` |

A request that bundles several kinds routes by its hardest part: the lowest-numbered yes.

## 2. Risk

Ask all three. Each yes adds the steps below to the playbook. Run them before the commit, unless the row says before the edit.

| Risk question | Adds |
|---|---|
| Could it destroy, corrupt or expose data: a migration, an apply to production, a deletion, a secret? | `blast-radius`. Confirm with the user before a migration, anything touching production, a bulk deletion or credential handling. |
| Does a part that many others rely on change: a shared library, schema, installer, global rule or hook? | `blast-radius`. For an instruction, hook, setting or permission: `check-the-instruction` before the edit, and `writing-for-agents` first when it is a skill, rule, `CLAUDE.md` or `AGENTS.md`. |
| Does it send anything outside: a push, a PR, a publish, a message, a deploy? | Confirm with the user before the send, including a draft PR that `implement-spec` opens. `pr` for a PR body. `node ~/.claude/scripts/writing-check.js` and `avoid-ai-writing` with `--style "$HOME/.claude/styles/ste.json"` on published text. |

## 3. Follow the playbook

Open `playbooks/<name>.md`. Make the first todo item `playbook: <name>; risk: <each yes>`, then copy the playbook's steps and the risk steps into the todo list before task-specific items. A step you skip stays in the list as `skip: <reason>`.

Start each named skill with the Skill tool; in Codex, open that skill's `SKILL.md`. Call pstack skills directly by name, never through `poteto-mode`.

Branch first when on the default branch, before any step that commits; `implement` commits to the current branch. Run a `commit` step only when the user asked for commits; otherwise leave the change uncommitted and say so.

The user's rules win over any skill a playbook calls: confirm before any outbound send, ask every question with the interactive question tool, write commit messages with `commit`, and pick each sub-agent's model with `who-builds`. Run one implementer at a time, each in its own worktree, unless the tickets are independent and the user asks for speed. Read-only reviewers, such as the two that `code-review` starts, may run in parallel.

When a playbook's "Route back" line fires, stop, say what you learned, and route again from step 1.
