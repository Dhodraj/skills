---
name: page-it-my-way
description: HTML document on any subject for a named reader, in the house look, its outline set by the reader's purpose. Use when the user asks for a document, report, plan, estimate, summary or decision as HTML. How something works is build-a-course, or explain-it-my-way for a video; a 3D view is show-it-in-3d; a PR is see-the-change; an app screen is design-the-ui.
---

# Page it my way

`$S` is this skill's folder. The page is built by `$S/build.py` from a content JSON; `$S/example-hiring-plan.json` shows every section kind. The look comes from two files. `$S/design.css` holds the font, the colour roles and the light and dark themes; every page skill shares it. `$S/layout.css` holds this skill's sizes and components. Light is the default, with a button for the dark theme.

## Steps

1. Name the reader and what they must do or know after reading. The outline follows that purpose. A decision goes from the answer to the options, then the cost and risk of each. A plan for the people doing the work goes step by step, each with how it is checked. A page on how something works follows one job in order, in the Follow one job style (`~/.claude/styles/follow-one-job.json`). Done when you can say the answer in one sentence and list the sections in the reader's order.
2. Write the content JSON beside the page, in the folder the user names. Put every number used twice in `facts` and write it as `{name}`. Done when each figure has one source. Name each file by what it holds, never "latest", "new", "final" or a version number.
3. Build: `python3 -I $S/build.py CONTENT.json PAGE.html`.
4. Check: `node $S/check.mjs PAGE.html --shots SHOTS_DIR`. Add `--glossary FILE` when the user keeps one. Add `--pages N` when the brief gives a length in pages. "One-page" means one printed A4 page: fit the content to it. The check runs headless Chromium through playwright and saves `light-1280.png`, `light-390.png`, `dark-1280.png`, `dark-390.png` and `page.pdf`. Open each one and look for wrapped labels, squeezed columns, bars out of proportion and boxes cut across pages. Fix every `FAIL` and every fault you see, then run it again. Exit code 2 with "NOT CHECKED" means playwright is missing. Run it again with `NODE_PATH` set to a `node_modules` folder that holds playwright. Ask the user for that folder if you do not know it. Install nothing without their yes.
5. Read check: `node $S/check.mjs PAGE.html --text > page.txt`. Give a fresh sub-agent `$S/read-check.md` and `page.txt` only, then fix each line it flags.
6. Tell the user the page path and that it is rebuilt. Leave their browser alone.

Done when check.mjs exits 0, you have looked at all four screenshots and the PDF, and the read check returns ok.

## Rules for the words

- The first screen holds the title, the answer in one sentence, three numbers and the one limit the reader must not miss.
- Beside a headline number, one line says what it covers and what it leaves out.
- Write only what the named reader needs. Use their name for every thing, and say each part at their level; technical names go below the reader's words.
- Define each key term and each name you coin on the page, before a table uses it. When the document has levels, define each level and check every item against it.
- Each line makes sense read alone: a full statement, actions as verbs, the outcome the reader gets.
- A name is the name alone, and says what the part brings, like its siblings. Its contents go in its description. Cards of one kind share one order: name, one short explanation, then parts.
- Each measure has one form and one value. A number that looks like a count is the count: number items 1 to N.
- Show the current plan and the chosen option only. Earlier figures, open questions and notes on the document or the work's progress stay in working notes.
- Group, label and colour by the grouping the reader knows; write a label as "Kind: value". A colour means one thing on the page. Items of another kind get their own section.
- Open each section with its visual: a timeline, cards, or a table that carries the section's point. A section never opens with a paragraph. Keep paragraphs under 60 words.
- Edit the user's quick wording into these rules before you insert it, and keep every fact.

## When the builder lacks a component

Add a section kind to `build.py` that uses the classes in `layout.css`. A new class goes into `layout.css` and uses the role tokens of `design.css`; the page itself holds no colours or sizes.

A new colour role goes into `design.css` in the skills repo, never into a copy. Then run `node shared/scripts/sync-design.mjs`: it copies the file into build-a-course, see-the-change and show-it-in-3d. Before you rename or remove a role, search those three skills for it. Check one page of each after a change.
