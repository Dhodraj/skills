---
name: show-it-in-3d
description: Offline page that explains a system, plan or decision, each topic a fitting 3D object tied to a short table. Use when the user asks for a 3D view; offer it in one line for a large plan or architecture. How one mechanism works is build-a-course; a page for a PR or commits is see-the-change; a document without 3D is page-it-my-way.
---

# Show it in 3D

The output is one HTML page that opens without a network. Each section has a heading, one or two sentences, a **3D object** that fits its topic, and a **short table** beside it. A click on a row points at its part, and a click on a part finds its row. The table carries the facts; the object shows how they relate.

## 1. Collect the facts

Work in `docs/shown-in-3d/<topic>/_make/` of the project. Outside a git repository, ask the user where to save it.

Write `facts.md` there, a numbered list. Never copy a credential into it. Give each fact its source (file and line, query, or URL) and the words or value found there. Mark what you infer as *inferred*. A value nobody has read is "Not confirmed", on the page too.

Keep the user's own names, parts and structure. Add no layer, group or name they did not use. Show as an option only what was really considered as one; ask when the sources do not say.

Done when every planned claim has a fact number.

## 2. Choose the picture for each topic

List the sections. For each, write the one thing the reader must see, then pick:

| The topic is about | Show |
|---|---|
| parts, containment, amounts, position, a route, before and after | a 3D object |
| tables, columns and keys, or exact links between many items | a flat SVG drawing |
| a list of values, open questions | a table alone |

The object comes from the topic: what does this thing look like, or what does it behave like? Boxes inside boxes suit containment, a tank suits a limit that fills up, a road with stops suits a sequence. Two sections share a kind of object only when they show the same thing. A stack of slabs for every topic is a failure.

When the user already has a drawing of the topic, keep its shape.

Done when each section has one line: topic, object, and what size, position and colour mean in it.

## 3. Write the page

Copy the two files of this skill's `assets/example/` into `_make/` and replace their content:

- `page.json`: all the words and tables. `scripts/build.py` refuses a page that misses a required field.
- `scenes.js`: one `scene()` per section with a `picture`. Read `references/scenes.md` before writing it.

Write whole, plain sentences. For a system or workflow, order the sections along one job as it moves through it, in the Follow one job style (`~/.claude/styles/follow-one-job.json`). A table beside an object has at most 10 rows and 4 columns. Split a section that needs more. `sizes` tells the reader what size and colour mean, or that they mean nothing. Say when an example or a number is invented.

```bash
python3 -I ~/.claude/skills/show-it-in-3d/scripts/build.py docs/shown-in-3d/TOPIC/_make docs/shown-in-3d/TOPIC/index.html
```

## 4. Check it

1. Run `node ~/.claude/skills/show-it-in-3d/scripts/check.mjs PAGE.html SHOTS_DIR` with a temporary folder for the pictures. Fix every `FAIL` and run it again. Exit code 2 means that a check did not run.
2. Open every `sheet-*.png`, and the single picture where a sheet is too small to judge. Look for a label on the wrong part, an object too small to read, and a picture that says something its table does not.
3. The check saves the page's words as `text.txt`. Run `node ~/.claude/scripts/writing-check.js` on it and fix the prose it flags.
4. Give a fresh sub-agent `facts.md`, `page.json`, `scenes.js`, the pictures and the sources, without your reasons. Ask it to check each claim at its source. Ask it also to compare each object's sizes, counts, order and colours with its table. Fix what it finds, then repeat step 1.

Done when the check exits 0, every sheet has been looked at, and the reviewer's errors are fixed. Tell the user the page path, what is not confirmed, and any check that did not run.
