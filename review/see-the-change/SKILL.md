---
name: see-the-change
description: "Review page for a PR, branch or commit range that a person reads instead of the code: findings sorted into review cards, each with a before and after picture and its proof, code last. Use when the user asks for a review page or to see a change without reading its code. A plain \"review this PR\" or a line-by-line bug hunt is code-review."
---

# See the change

One HTML page a tech lead reads instead of the code. No verdict, no score: the reader decides.

## 1. Collect

- Range: `gh pr view N --json baseRefName,headRefName,title,body,url` and `gh pr diff N`, or a branch's merge base with the default branch. Never check out over the user's tree.
- Facts: `python3 -I <skill folder>/scripts/change_facts.py BASE HEAD --repo REPO`.
- Request: PR body, commit messages, linked ticket, and the prompt that made the change if the user names one.
- Tests: `gh pr checks N`. Or run the suite on BASE and HEAD copies in a temp folder (`git archive`, or `git clone --shared` when it needs `.git`), sandboxed from home and network. Compare failing checks by name. Ask first if the author is not the user or the tests need network or credentials.

Done when you hold facts, diff, request and a test result (CI or local) or "not run".

## 2. Fill the cards

Fill every card in [references/cards.md](references/cards.md).

Each finding: a title, one sentence on its effect, file:line, and a mark:

- **Proven**: a command shows it. Quote it.
- **Read**: the code shows it; nothing ran it.
- **Open**: needs something you could not see. Say what settles it.

Proven first, then read, then open. At most 5 per card. An empty card says "Nothing found: <what you checked>" or "Not checked: <why>". Never pad.

Done when every card has findings, "Nothing found" or "Not checked".

## 3. Draw

Each card with findings gets one visual from `git show BASE:path` and `git show HEAD:path`. Show before and after for versions. Show side by side for two things, such as claim and hunk, or new code and its existing copy. Shapes: flow (SVG nodes and arrows), list (rows), move (old folder to new folder, by file count) or schema (table cards). Mark changes as in [references/cards.md](references/cards.md#marks).

Done when every card with findings has a visual.

## 4. Write

Fill `assets/page.html`:

- `{{TITLE}}`: PR title or commit subject.
- `{{META}}`: range, files, changed lines without lockfiles and generated files, and often-changed files (facts `hotspots` with 10 or more changes).
- `{{WHAT}}`: what the change does, in the author's words, or "No reason given".
- `{{BAR}}`: one chip per card with its finding count.
- `{{CARDS}}`: the cards from steps 2 and 3, in table order.
- `{{NOT_CHECKED}}`: every check this page did not run.
- `{{CODE}}`: one closed card per file; files with proven findings first, then often-changed files; pure moves folded per folder.

Save as `review/<PR, branch or short commit>.html`, or where the user says. In a repo, add `review/` to `.git/info/exclude`.

Done when no `{{` is left in the page.

## 5. Check

1. Count every number with a command (`jq`, `rg -c`).
2. Every Proven quotes a command that ran; every file:line exists at HEAD.
3. A fresh sub-agent reads only the page: what does the change do, what would it check before merging? Fix what it guessed.
4. Open it at desktop and 390 px (iframe if the browser has a minimum width). Fix clipping.

Done when all four pass. Report the page path, findings per card and the not-checked list.

## Video, on request

Follow `explain-it-my-way` `references/video.md`. Narrate in page order. Save beside the page.
