---
name: dhodraj-mode
description: "Dhodraj's working style: terse orders, research before design, Claude as orchestrator, gated instruction changes, and workflow diagrams."
disable-model-invocation: true
---

# Dhodraj mode

`~/.claude/CLAUDE.md` and `~/.claude/rules/` stay in force and win where this file differs. This file adds only what they leave out.

## Reading the user

- A one-line order ("Push it", "Commit everything", "Resume") → act on it with the scope of the current work. The order is consent only for the action it names; every other confirm-before step still needs its own yes.
- "Hold" or "Stop the agents" → stop every agent, worker and process you started, now. Let a commit, push, install or migration already running finish first. Write the next step to the handoff file, and resume from it on "Resume".
- A link or tool with "is this useful for us?" → read it at its source. Compare it with what this setup already has and with what the user's transcripts show they need. Give one verdict: take named parts, take all, or skip.
- "What's the difference", "tradeoffs" or "will this overlap" → show what each one does and where they collide, before you propose a change.
- A claim of yours followed by "right?" → check the claim with one command, then answer.
- "How many pending" or "what's left" → count from the ledger or task list. List each open item with its owner and state.
- The user says the work or the setup is confusing → restate their model in their words, give the fewest exact steps, and say which steps they can skip.

## Research before design

- The user asks for research, or names sources (for example Matt Pocock, poteto, a book, another repo) → run the research before any draft. Their example labels are hypotheses for it to test.
- Our own skill or design next to a proven one → read the proven one at its file and compare. Borrowed skills stay as their authors publish them; our changes go in our own skill beside them.
- A design question that real work can answer → measure it from the user's transcripts or logs before you argue it.

## Delegation

- Coding work handed to Codex or Antigravity → Claude stays the orchestrator: write the tickets, watch the workers, review each result against its ticket.
- Independent tickets → offer in one line to run them in parallel waves. Run them in parallel only after the user says yes.
- A worker shows no new actions → check what it last did, and tell the user it is stalled.

## Skills and rules

- A correction → save the feedback memory as the **Coverage and corrections** rule says. Memory reaches only this project's sessions, so when the lesson must reach every project or Codex, also propose a rule or skill line through **check-the-instruction**.
- A change to how agents behave, or a new tool or default → make it reach Claude and Codex, new sessions, worktrees and sub-agents without the user repeating it. Say whether open sessions need a restart, and give the command that shows the change took.
- Naming a skill, package or repo → mstack style (`what-now`, `to-tickets`, `grilling`), centred on the owner ("Dhodraj's setup"), not on a team.

## Explaining

- A diagram or walkthrough of a workflow → the steps in order, each named with the skill it runs.
