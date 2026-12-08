---
name: what-now
description: "Pick the workflow before a change or a code question starts: an outage, docs or wording only, a bug whose cause is unknown, behaviour still undecided, a build or refactor whose approach is open, a data migration, a release, a change resting on unchecked tool or vendor behaviour, a small fully known change, a read-only question, or research."
---

Route the work, then follow one playbook. If the user named a skill, a playbook or `poteto-mode`, run that instead. A worker started on a ticket or brief follows that ticket and skips this router. When a prompt states no request, ask the user what to do.

Unless you are that worker, first read `../dhodraj-mode/SKILL.md`, relative to this file, with the file tool, not the Skill tool. Follow it for the whole task, on every route and with any skill the user named. If the file is missing, go on without it.

A message that steers work already under way is not a new route: keep the running playbook and add each standing constraint it sets to the first todo item. A handoff uses `handoff`; picking up earlier work starts with `recall`, then routes the next step.

## 1. Route

Answer question 1 first. If it is no, and the user asks only how, why, whether or which option, for a PR review, or for a written report, audit or ledger of findings, and names nothing else to change, open `playbooks/just-ask.md`. If the user asks for research, or the answer rests on outside sources that one doc lookup does not settle, open `playbooks/dig-it-up.md` instead.

Otherwise answer each question below from what the request, the code and a quick check show now, before any change. A cause found later routes back; it does not change the first route. Where an answer is still a guess, that thing is unknown: answer yes. Ask in order; the first yes picks the playbook.

| # | Question | Yes opens |
|---|---|---|
| 1 | Is something live harmed now: a service down or wrong for its users, data being lost or corrupted, a secret exposed? Yes when the user, an alert or a log shows it happening now. | `playbooks/put-it-out.md` |
| 2 | Is the only work left to release or deploy a change that is already built and whose checks pass: release notes, a deploy, a rollout? | `playbooks/ship-it.md` |
| 3 | Does the work only write or change documents, diagrams, sheets, messages, records, comments or wording, in the repo or outside it? Yes when no program, test, rule, skill, hook, prompt or setting acts differently after it. A plan, spec or ticket for a change routes by that change. | `playbooks/fix-the-words.md` |
| 4 | Is something broken, and can you not yet name the line, setting or input that causes it? Broken means a run, test, check or screen differs from what the user or the tests expect. | `playbooks/hunt-the-bug.md` |
| 5 | Is the behaviour still undecided? Yes when you cannot write the acceptance checks (what the user sees, the rule, what counts as done) from the request and the repo without asking. | `playbooks/pin-it-down.md` |
| 6 | Does the change move or reshape data that is in use, or move a running system onto another store, schema, service, or database or platform version? A release of the project's own code is not a migration. | `playbooks/move-house.md` |
| 7 | Can you write the acceptance checks, but not yet name the files to change and the shape of the change: types, modules, data? A refactor that must keep behaviour lands here. | `playbooks/find-the-shape.md` |
| 8 | Does the change depend on how an outside tool, vendor, platform or machine behaves, in a way that no doc, source file, test or run output in this repo or this session shows? A call that the repo already makes shows only the behaviour that call relies on now. | `playbooks/poke-it-first.md` |
| 9 | None of the above. | `playbooks/just-do-it.md` |

A request that bundles several kinds: if the parts can ship apart, route each part on its own; otherwise route by its hardest part, the lowest-numbered yes, and route what is left when that playbook ends. The first todo item lists one route for each part.

## 2. Risk

Ask every question. Each yes adds the steps below to the playbook. Run them before the commit, unless the row says before the edit. For the data question, answer yes only when a mistake would be hard to undo: a change that a revert fully undoes, and that has not run anywhere yet, answers no. Whatever the answers, confirm with the user before a migration, anything touching production, a bulk deletion, credential handling, a force-push or history rewrite, or a dependency install.

| Risk question | Adds |
|---|---|
| Could it destroy, corrupt or expose data: a migration, an apply to production, a deletion, a secret? | `blast-radius`. For a secret: refer to it by name and pass it as `"$VAR"`. Read a key from a dotenv file only with `~/.claude/scripts/envkey.sh`, and take a credential only from the source the task names. Never print a secret or write one into a file, commit or command; when a file must hold one, write a `.example` with placeholders and ask the user to fill the real file. |
| Does a part that many others rely on change: a shared library, schema or installer, or any rule, skill, `CLAUDE.md`, `AGENTS.md`, hook, setting or permission? | `blast-radius`. For an instruction, hook, setting or permission: `check-the-instruction` before the edit, and `writing-for-agents` first when it is a skill, rule, `CLAUDE.md` or `AGENTS.md`. |
| Does it send anything outside: a push, a PR, a publish, a message, a deploy? | Confirm with the user before the send, including a draft PR that `implement-spec` opens. `pr` for a PR body. `node ~/.claude/scripts/writing-check.js` and `avoid-ai-writing` with `--style "$HOME/.claude/styles/ste.json"` on published text. |
| Does it change who can do what, or how secrets or outside input are handled: auth, permissions, tokens, keys, input from users, files or other systems? | `blast-radius` from an attacker's side: what a forged input, a stolen token or a wrong permission reaches. `principle-boundary-discipline` at each place outside input enters. A test that a denied request stays denied. |
| Does it remove or replace an API, command, file, setting or name that other code, repos or users call? | Before the edit, `principle-migrate-callers-then-delete-legacy-apis`: find every caller, including other repos and docs, move each to the new form, then delete the old one in the same change. Tell callers outside the repo before it ships; that message is a send. |
| Is the point of the change speed, memory or cost, or does it touch a path the project measures for speed? | Before the edit, measure a baseline on the real surface. After it, measure again the same way. Vet each number with `benchmark-checklist`, and report both numbers with the command. |

## 3. Follow the playbook

Open `playbooks/<name>.md`. Make the first todo item `playbook: <name>; risk: <each yes>; scope: <the files or parts you expect to touch>`, then copy the playbook's steps and the risk steps into the todo list before task-specific items, and make its exit check the last item. Before you report done, confirm each exit-check line with the command, file or screenshot that shows it. A step you skip stays in the list as `skip: <reason>`.

Start each named skill with the Skill tool; in Codex, open that skill's `SKILL.md`. Call pstack skills directly by name, never through `poteto-mode`.

Branch first when on the default branch, before any step that commits; `implement` commits to the current branch. Run a `commit` step only when the user asked for commits; otherwise leave the change uncommitted and say so.

The user's rules win over any skill a playbook calls: confirm before any outbound send, ask every question with the interactive question tool, write commit messages with `commit`, and pick each sub-agent's model with `who-builds`. Run one implementer at a time, each in its own worktree, unless the tickets are independent and the user asks for speed. Read-only reviewers, such as the two that `code-review` starts, may run in parallel. When a skill you start would start `arena`, `swarm` or `figure-it-out`, offer it in one line and run it only if the user says yes.

When a playbook's "Route back" line fires, the work outgrows the scope in the first todo item, or the user changes the subject mid-playbook, stop, say what you learned, and route again from step 1.

Two hand-offs hold in every playbook. When something live is harmed, open `playbooks/put-it-out.md` at once. When the user asks for a release or deploy, open `playbooks/ship-it.md` after the exit check passes.

## 4. Code principles

When a step writes or changes code, open `principles.md` and follow it. A ticket or brief names the principles its change turns on, because a worker skips this router.
