---
name: see-the-change
description: "One local HTML page that lets a person approve or stop a pull request, branch or commit range without reading its code: verdict, what to check first, before and after views, risk signals, what the tests prove. A video on request. Use when the user asks for a review page or to see a change without reading its code. A plain \"review this PR\" and a line-by-line bug hunt are code-review."
---

# See the change

Make one page that a reviewer reads in a few minutes and can act on. The page states facts measured from git, the diff and the tests, and it names what nobody checked. It never claims a check that did not run.

## 1. Collect the change

- Find the range. For a pull request, use `gh pr view N --json baseRefName,headRefName,title,body,url` and `gh pr diff N`. For a branch, use its merge base with the default branch. If the head commit is not in the local repository, fetch it; never check it out over the user's working tree.
- Run `python3 -I <this skill's folder>/scripts/change_facts.py BASE HEAD --repo REPO`. It prints JSON with the size, the kind of each file, whitespace-only files, renames, hotspots and missed partners. It lists files with 3 or more changes as hotspots; only 10 or more is a risk signal.
- Read the pull request body, the commit messages and any linked issue. These are the author's claims.
- Read the CI and test result: `gh pr checks N`. Or run the project's tests on copies of BASE and HEAD that `git archive` makes in a temporary folder. Run code from the change only in those copies. Ask first when the author is not the user, or the tests need the network, a service or a credential. Note which result you used.

Done when you hold the facts JSON, the full diff, the author's claims and a test result or "not run".

## 2. Check the claims against the diff

For each claim the author makes, find the hunk that does it, by file and line; `git diff -U0` gives the line numbers. Mark each claim done, partly done or not in the diff. List any change the diff makes that no claim mentions.

Write the why in one or two sentences from the author's own words. If the author gave no reason, write "No reason given".

Done when every claim has a mark and a file and line.

## 3. Project each changed aspect

A projection is a before and after view of one aspect of the system. Take both sides from the code itself, with `git show BASE:path` and `git show HEAD:path`. Where a command shows the aspect, such as `--help` or a schema dump, run it on both versions.

Make a projection only for the aspects this change touches:

- Behaviour a user or caller sees: output, responses, screens, errors.
- Public interface: exports, function signatures, routes, CLI flags, events.
- Data: schema, migrations, stored formats.
- Dependencies: packages added, removed or moved to another version.
- Config and environment: settings, flags, secrets by name only.
- Build, CI and deploy.
- Anything removed: say what was deleted and whether anything else still uses it.

Show each as a table with before, after and the change, marked added, removed or changed. Fold the aspects that did not change into one line.

Done when every touched aspect has a table taken from the code.

## 4. Find the risks

Report each signal that applies, with its number:

- More than 8 files, or more than about 400 changed lines, not counting lockfiles and generated files.
- A missed partner: a file that usually changes with a touched file but did not change this time.
- A hotspot: a touched file changed 10 or more times in the history window.
- A public interface change.
- Structure and behaviour changed together, such as a rename or move inside a feature change.
- A deletion that something else may still use.
- No reason given.

Then write the check-first list. Each item names one case nobody verified and its likely effect if it is wrong. For example: "The restart path is untested; a crash here leaves jobs stuck." Take the cases from untested behaviour changes, missed partners, unhandled errors and removed code. Never pad the list; write "None found" when it is empty.

Done when every signal has a number and every check-first item has a case and an effect.

## 5. Map what the tests prove

For each behaviour change, name the test that covers it by file and line, or write "untested". Give the test result from step 1, and say whether it ran in CI or locally.

Done when every behaviour change has a test or the word "untested".

## 6. Pick the lines worth reading

Choose 1 to 3 hunks a person should read in full, the riskiest first, each with its file, line and one line on why. Say why the rest is safe to skim, such as "formatting only" or "tests only".

## 7. Write the page

Copy `assets/page.html` and fill its sections in this order:

1. The one-line what, then the verdict with its reason in one line:
   - Stop: a test fails on HEAD that passes on BASE, or a check-first item would break users, data or other code.
   - Check first: the check-first list has items. Name the first one.
   - Ready: the check-first list is empty and every test passes. With no test result, the verdict is at most Check first, and "tests not run" is an item.
2. Tiles: files, changed lines, risk signals found, and the test result.
3. The check-first list from step 4.
4. Waits on you: only decisions the reviewer must make.
5. Why this change, with the claim marks from step 2.
6. What changes, aspect by aspect: the projections from step 3.
7. Risk signals from step 4.
8. What the tests prove.
9. Read these lines.
10. Not checked: every check this page did not run.
11. Every file, grouped by kind and riskiest first, inside the closed details block.

Draw one diagram, as inline SVG, only when the change alters a flow between parts; show the flow before and after. Keep sentences short and put comparisons in tables. Use the names the code uses. Save the page as `review/<PR number, branch or short commit>.html` in the repository, or in the folder the user names. Add `review/` to `.git/info/exclude` so it stays out of commits.

## 8. Check the page

1. Every number on the page matches the facts JSON, the diff or a command's output. Count only with a command, such as `jq` or `rg -c`.
2. Give the page alone to a fresh sub-agent. Ask it what the change does, what to check first and what it would decide. Fix any place where it guessed or got the change wrong.
3. Open the page in a browser at desktop and phone width. Fix anything clipped or past the edge.

Report the page path, the verdict and the check-first list.

## Video, only on request

Follow `references/video.md` in the `explain-it-my-way` skill. Narrate the page in its order: the verdict, the why, each projection, the check-first list and the lines to read. Save the video beside the page with the same name. For the cold-viewer check, ask the step 8 questions.
