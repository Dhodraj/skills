---
name: file-it-my-way
description: "Reorganise a folder tree, down to its deepest folder, by who reads it and what they look for there: plan the new tree, move nothing until the owner approves, fix every link, and prove no file was lost. Use when the user asks to organise, tidy, sort or restructure a folder, or says a folder holds too many files. Moving source code between modules is a refactor, not a filing job."
---

# File it my way

Reorganise one folder tree around its readers. Plan first, move only after the owner approves the plan, then prove that every file survived and every link still resolves. Steps 1 and 2 change nothing.

## 1. Read the folder the way its owner does

Work on the folder the user names. If none is named, ask; never reorganise a home folder, a system folder or a whole drive in one pass.

List the tree with a count of files in each folder and each folder's depth. Then build the reading map:

- Readers: who opens these files (the owner, a team, a client, a manager, a tool), and the question each brings. Take them from file names, titles, first lines and the owner's own words.
- Pieces of work: files that belong together. Examples are an HTML page and its PDF export, a source and its render, and a report and its data.
- Status: active, or finished and kept only for reference. An item with no sign of being finished is active.
- Fixed paths: anything that must stay where it is. This covers `.git` and other tool folders, package and build files, CI folders, and a root README or index. It also covers any file whose path a script, config or build names, or another repository links to. Search the folder and its repository for each name with `rg -F -l --hidden -g '!.git' --` before you call a path free. A path named only in a Markdown or HTML link in this repository is not fixed, because step 4 rewrites the link. A path a script, config or build names stays fixed unless the owner agrees to rewrite that reference.

Ask the owner, in one round, only what the files cannot tell. That is who reads what, which items are finished, and any group names they already use.

Done when every item has a reader and a status, or a fixed mark.

## 2. Draw the new tree

Apply these rules at every level, from the top down to the deepest folder:

- Group by reader first, then by the question or task the reader brings. Group by file type only at the last level.
- Name each folder in the owner's words for what it holds. Never use `misc`, `other`, `stuff`, `new` or `old`.
- Split a folder when it holds more than about 10 items that fall into 2 or more groups of 2 or more. When they do not group by topic, split the folder by file type, such as `html/` and `pdf/`.
- Never make a folder for one file, except an `archive` folder, and never a folder that holds only one folder. A folder for one piece of work, such as one HTML and its PDF, is allowed.
- Keep the tree to about 3 levels below the starting folder. Go deeper only when a level would pass about 10 items.
- Keep a piece of work together, unless its folder is split by file type. Where pieces group, give each group a folder holding one HTML and one PDF per piece. When one file of a piece is fixed, keep its partners beside it. Offer the owner the move with that reference rewritten.
- At the root, keep only the top group folders, fixed items, one entry point such as a README, and the top `archive` folder.
- Move finished items into an `archive` folder inside their group. Items with no group go to an `archive` folder at the top. Never delete a file. List exact duplicates (same hash in a `snap`) for the owner, and keep each copy where the plan puts it.

Write the plan as a moves file: one line per move, `old path<TAB>new path`, relative to the starting folder. Each old path is a path in the tree as it is now; no line moves a path that another line creates. Moving a folder moves everything under it, so list a folder once rather than each file inside it. A file that leaves its folder for elsewhere goes on a line before that folder's line. Keep the moves file outside the folder, at `~/.local/state/file-it-my-way/<folder name>-$(date +%F).tsv`.

Show the owner the tree before and after, as indented lists, with the number of moves and every fixed path. Move nothing until the owner approves. If the owner is away, stop here and leave the plan for them.

Done when the owner approves the plan, with any changes they asked for.

## 3. Move

`scripts/check.py` is in this skill's folder; give its full path when you run it.

1. Record the tree first, beside the moves file: `python3 -I scripts/check.py snap FOLDER BEFORE.tsv`, and save the output of `python3 -I scripts/check.py links FOLDER` as `LINKS-BEFORE.txt`.
2. Create the parent folder of each new path, never the new path itself. A move into an existing folder lands inside it. Then make each move in the order of the moves file, with `git mv` for a path git tracks and `mv -n` for any other. `mv -n` skips an existing target without an error. So before each move, confirm the new path does not exist, and after it, confirm the old path is gone. Rename a path whose name changes only in letter case through a temporary name.
3. Stop at the first failed move, and report it with the moves already made.

Done when every line of the moves file is applied.

## 4. Fix every reference

For each old path in the moves file, search the folder and its repository with `rg -F -l --hidden -g '!.git' -- "<old path>"`. Search again for the bare file or folder name. Rewrite each hit that points at the moved item to its new path; a bare name can also match another file or plain words. Recompute a relative link from the new location of the file that holds it, and recompute the links inside each moved file too.

This covers links in Markdown and HTML, scripts, configs, CI files, imports and any document that lists paths. References from outside the repository, such as bookmarks and other repositories, cannot be found; list them as a risk in the report.

Write the new path of each edited file, relative to the starting folder, to an edits file. Keep it beside the moves file.

Done when every hit that points at a moved item uses its new path.

## 5. Prove nothing broke

Run each, and fix what fails:

1. `python3 -I scripts/check.py snap FOLDER AFTER.tsv`, then `python3 -I scripts/check.py check BEFORE.tsv AFTER.tsv MOVES.tsv EDITS.txt`: it must report `ok`.
2. `python3 -I scripts/check.py links FOLDER`: it must list nothing that `LINKS-BEFORE.txt` does not, allowing for the new paths of moved files.
3. The project's own build, tests or link check, where it has them.
4. In a git repository, `git status` shows renames and the edited references, and nothing deleted.

Report the tree after, the number of moves and the path of the moves file. Also list the references outside the repository that could not be checked. To undo, apply the moves file in reverse order with its two columns swapped, then revert the edited references.

Done when all four pass.
