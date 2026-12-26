---
name: see-the-change
description: "Review page for a PR, branch or commit range that a person reads instead of the code: findings sorted into review cards, each with a before and after picture and its proof, code last. Use when the user asks for a review page or to see a change without reading its code. A plain \"review this PR\" or a line-by-line bug hunt is code-review."
---

# See the change

One HTML page a tech lead reads instead of the code. Write it for a reader new to the repo and the product. No verdict, no score: the reader decides.

## 1. Collect

- Range: pin BASE and HEAD as commit IDs. For a PR, `gh pr view N --json baseRefOid,headRefOid,title,body,url`; BASE is `git merge-base <baseRefOid> <headRefOid>`. If HEAD is not local (a fork), `git fetch origin pull/N/head`. For a GitLab MR, `glab mr view N -F json -R <group/project from the origin URL>` (`diff_refs.base_sha`, `sha`), `glab mr diff N -R …` and `glab ci status -R …`. For a branch, use its merge base with the default branch. For a repo's first commit, BASE is `ROOT`. Never check out over the user's tree.
- Facts: `python3 -I <skill folder>/scripts/change_facts.py BASE HEAD --repo REPO`. Keep the diff and long logs in files; read them by the part you need.
- Request: PR body, commit messages, linked ticket, and the prompt that made the change if the user names one.
- Tests: `gh pr checks N`. Or run the suite on BASE and HEAD copies in a temp folder (`git archive`, or `git clone --shared` when it needs `.git`), sandboxed from home and network. Compare failing checks by name. Ask first if the author is not the user or the tests need network or credentials. Record which state you got: passed, failed, never ran, or could not be read.

Done when you hold facts, diff, request and a test state.

## 2. Fill the cards

Fill every card in [references/cards.md](references/cards.md) into a findings file. When you delegate this step, use sonnet. Write it in the format `python3 -I <skill folder>/scripts/page.py --help` prints.

Each finding: a title, one sentence on its effect, file:line, and a mark. Write the title and the effect for a reader new to the product. Say in plain words what changes for a person or a caller. A code name may follow the plain words, never replace them. The marks:

- **Proven**: a command shows it. Quote it.
- **Read**: the code shows it; nothing ran it.
- **Open**: needs something you could not see. Say what settles it.

Cite added and changed lines at HEAD. Cite removed lines at BASE and mark them `"at": "base"`. Within each mark, changes to interfaces, stored data and data models come first. At most 5 per card. An empty card says "Nothing found: <what you checked>" or "Not checked: <why>". Never pad.

Done when every card has findings, "Nothing found" or "Not checked".

## 3. Draw

For each card with findings, add the picture its row in [references/cards.md](references/cards.md) names, as a spec in the findings file. `python3 -I <skill folder>/scripts/draw.py --help` lists the kinds. Take both sides from `git show BASE:path` and `git show HEAD:path`. Follow the [Before and after](references/cards.md#before-and-after) and [Marks](references/cards.md#marks) rules.

Done when every card with findings has a picture spec.

## 4. Build

`python3 -I <skill folder>/scripts/page.py build FINDINGS.json BASE HEAD --repo REPO -o PAGE`. It fills `assets/page.html`, the count bar, the pictures and the code section, and masks values after secret-looking names in the diff, then runs the page checks and writes PAGE only when none fails. Open `what` with one sentence on what the product and the changed part are. Put these header facts in the findings file, each with why it matters to the reader:

- often-changed files (facts `hotspots`, 10 or more changes);
- files with one author (facts `knowledge`), left out when every file has one author;
- whether a plain `git revert` undoes the change, or leaves a migration, stored format, sent message or published artifact behind.

Save PAGE as `review/<PR, branch or short commit>.html`, or where the user says. In a repo, add `review/` to `.git/info/exclude`.

Done when the build exits 0. On exit 1 or 2, fix what it prints and build again.

## 5. Check

1. After any hand edit to PAGE, `python3 -I <skill folder>/scripts/page.py check PAGE FINDINGS.json --repo REPO --base BASE --head HEAD` prints no FAIL.
2. Every Proven quotes a command that ran.
3. A fresh sub-agent reads only the page with the code section closed, as someone new to the repo and the product. It answers: what does the change do, what would it check before merging, and which words would a person new to the product not know? Fix what it guessed; explain or replace each word it lists.
4. Save the findings file's prose to a file, one paragraph per field: `what`, header facts, notes, finding titles and effects. Run `node ~/.claude/scripts/writing-check.js FILE` on it and fix what it flags.
5. Open it at desktop and 390 px (iframe if the browser has a minimum width), in light and dark. Look at the pictures; fix what is unreadable or clipped.

Done when all five pass. Report the page path, findings per card and the not-checked list.

## Video, on request

Follow the `explain-it-my-way` skill with this page in place of a course: the findings file holds the facts, and the cards are the lessons. Narrate in page order. Save beside the page.
