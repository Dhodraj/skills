---
name: tidy-the-instructions
description: "Sweep every instruction an agent loads (CLAUDE.md, AGENTS.md, rules, hook text, skills) for cut limits, conflicts and duplicates, report each with evidence, and apply the fixes the user picks. Use only when the user runs /tidy-the-instructions."
---

Instructions pile up: a rule added for an old model, a hook that injects text, a skill copied into a project. This sweep finds where they cut, hide, contradict or repeat each other, proves each finding, and fixes only what the user picks. The sweep is read-only until step 5.

## 1. Take the measured rows

Run `~/Agents-System/install.sh --check` and keep the rows under **Instruction limits**. Each `warn` row is a finding as it stands: a memory index the loader cuts, a CLAUDE.md near its line target, a skill description past a loader's cut, one skill name in two folders one agent loads, or the Codex skill list near its budget. Its row text is the evidence; do not measure those again by hand.

If the installer is absent or the section is missing, say so in the report and go on with step 2.

Done when every `warn` row is a finding with an ID.

## 2. List what loads

Build the **load set**: every file and text an agent reads without being asked.

- Global instructions: `~/.claude/CLAUDE.md`, `~/.claude/rules/`, `~/.codex/AGENTS.md`.
- Project instructions: each `CLAUDE.md` and `AGENTS.md`, nested ones too, in the project folders the user works in. Ask which folders if none are obvious.
- Hook text: what hooks inject at session start and on each prompt. Read it from the newest transcripts (`~/.claude/projects/*/*.jsonl`, `~/.codex/sessions/`), not from the hook scripts, because the record shows what the agent saw.
- Skills: the skill list from the same transcripts, and each `SKILL.md` description.

Done when each item has a path and a size in characters.

## 3. Sweep the judgement checks

Run every check over the whole load set.

- **Conflict.** Two instructions that tell the agent different things for one request. Quote both sides with `file:line` each, and give one plausible request that triggers both. Include hook text and harness reminders as sides.
- **Repeat.** One rule stated in more than one place. List every place with its size. The fix keeps one home and cuts the rest.
- **Twin skills.** Skills with different names that do the same job. Compare descriptions, then count how often each was started: `Skill` tool calls in Claude transcripts and skill reads in Codex sessions. State the number of transcripts and the date range.
- **Restated layout.** A project `CLAUDE.md` or `AGENTS.md` that copies what the repo already shows (a folder tree, a tool map, a skill table) or keeps a log of past work.
- **Restated harness.** A line that tells the agent what it already does by default, or what the harness already says. Quote the harness text it repeats.

Done when each check has findings or a line that says "none found" and what was searched.

## 4. Write the report

Write `~/.local/state/claude-system/runs/<YYYY-MM-DD>-tidy/report.md`. Open with the bottom line: how many findings, and the ones that cut or hide an instruction. Then one table:

| ID | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|

- **Severity.** `high`: a loader cuts or hides an instruction, or a conflict changes the outcome of a likely request. `medium`: a conflict on a rare request, a repeat or twin that costs context every session. `low`: clutter with no change in behaviour.
- **Evidence.** The command or `file:line`, the measured value, and the sample size behind any count.
- **Fix.** One line: the edit, the file, and what it removes or keeps.

End with what was measured, what was inferred, and what was not checked.

## 5. Apply what the user picks

Ask with the question tool which fixes to apply, at most four per question, highest severity first. A fix the user does not pick stays in the report.

For each picked fix:

1. Run `check-the-instruction` on the change before applying it, and apply the wording it returns.
2. Edit the source of the file, never an installed copy. Where an installer copies the file, run its install afterwards.
3. A file in another project: ask before the edit. A repo with more than one author in `git log --format='%an' | sort -u` is a team repo; propose a rename or a note to its owners, never a deletion of a shared skill.

Run `~/Agents-System/install.sh --check` again and confirm each fixed `warn` row is gone. Mark each finding in the report as fixed, declined or open.
