---
name: build-a-course
description: Course of HTML lesson pages on how something works, the mechanism drawn on one worked example, in the user's page style. Use when the user asks for a course, lesson or page on how something works. An explainer video is explain-it-my-way; a course taught over sessions in a workspace is teach.
---

# Build a course

The output is a **course**: one HTML **lesson page** per topic, plus an index of every page in the course folder. Each page is a map of lessons, one lesson on screen at a time, answer first, the **mechanism** drawn, short plain sentences. The worked example `assets/example-prompt-caching.html` is the template: its look, layout, navigation and diagram style are the target for every page.

The point of every page is the mechanism: the engine underneath, named by its real name and drawn on one real example. A page that tours features and commands without it has failed, however polished.

## 1. Find the mechanism

Name, before writing anything else:

- the **engine**: the component that does the work, by its real name (for example tree-sitter turning each file into an AST, or the K,V tensors a transformer keeps per token);
- one **worked example**: a real input small enough to draw whole (one file, one request, one row);
- the **naive model**: what a smart newcomer would guess happens, and the one fact that breaks it.
- **where it lives for the reader**: the tool they use where this happens, and what of theirs feeds it (for example: Claude re-sends the whole chat, what they typed and what it wrote back, on every turn, and that is what gets cached).
- the **story**, when the thing was built or chosen: the problem, the options weighed, and why this one won. Write "none" otherwise.

Done when all five are written down in one line each, before the first draft. If you cannot name the engine yet, research until you can; ask the user only about scope.

## 2. Collect facts from primary sources

Read the official docs, specs, papers or source code. Write a facts file beside the page: numbered facts, each with its URL and the quoted line. Every number on the page traces to a fact. Anything you infer is marked *inferred*; anything you could not confirm goes on a **not confirmed** list.

Where the engine runs on this machine, test each mechanism claim on the worked example: a round trip, a part removed, or an input swapped. Record each result as a fact. A maker's description proves only what the maker says; when an experiment contradicts it, teach the result.

Done when every claim you plan to make has a fact number or an *inferred* tag.

## 3. Write the lesson script

One markdown file, one heading per lesson, in this order (drop a lesson only when the topic has nothing for it):

1. **Start here**: the answer as a claim heading, a bottom-line card (one or two sentences) that names the mechanism and where it lives in the reader's own tool, and stat tiles for the key numbers.
2. **Under the hood**: one or more lessons on the engine from step 1, each with a diagram of the worked example. Tell the worked example as one job, in the Follow one job style (`~/.claude/styles/follow-one-job.json`). Tell it in the order it happens, each step as "when this happens, it does that, because". Name each part when the job reaches it. Walk it through every transformation, from the raw input to the output the reader sees. For each step, show what goes in, what the step does and what comes out, with real values. A step stated only by its result (for example "the clip becomes a grid of codes") is a gap. This is the lesson the user reads first, so it is never thin.
3. **Why not the obvious way**: the naive model, and the fact that breaks it.
4. **How it is decided or matched**: the rule or algorithm the engine follows, as a decision flow.
5. **Impact**: the worked example with real numbers and the arithmetic shown.
6. **Where it breaks**: the common ways it goes wrong, each with its one-line fix.
7. **Seeing it**: where the effect shows up for the user (a field, a log line, a command).
8. **Check yourself**: 3 to 5 questions that make the reader retrieve the mechanism, each with a hidden answer.
9. **Not checked**: the not-confirmed list, in plain words.

When step 1 found a story, tell it after Start here. Give the problem, the options weighed, why this one won, then what it does for the reader. Under the hood follows. With more than one problem, give each problem its own run, from the problem to its Under the hood.

Write every page in plain English and whole sentences. Keep one idea per sentence, at most 20 words a sentence and at most 2 sentences a paragraph. Never drop articles or write fragments to meet a limit; split the idea or cut a clause instead. Technical terms, numbers, names and code stay exact. Lesson headings are claims or questions. Give every term the reader may not know a one-line meaning where it first appears. Short words never drop the mechanism: depth stays, length goes.

Done when each lesson names its diagram (or says none) and its facts. If the user is in the chat, tell them the Under the hood job there, in that style. Ask for the first step where their picture differs, and build only after they say it matches.

## 4. Build the page

Copy `assets/example-prompt-caching.html` and keep its `<head>`, `<style>`, theme button, side nav, map, pager and scripts. Replace the map tiles and lessons with your script. In the copy, point the `design.css` link and the `fonts/` URLs at `../_assets/`. Colours, type, spacing and components follow `design.md`; colours and the light and dark themes come from `assets/design.css`. Draw each diagram as hand-written inline SVG following `references/diagrams.md`.

Save the lesson as a bundle at `<project>/docs/explained-my-way/<topic>/`, creating `docs/` if needed. Outside a git repository, ask the user where to save it. The bundle:

```
docs/explained-my-way/
  index.html          titled "Explained my way": one card per lesson, rebuilt from every lesson.json
  _assets/design.css  copied from the skill's `assets/design.css`
  _assets/fonts/      Space Grotesk and JetBrains Mono woff2, copied from the skill's `assets/fonts/`
  <topic>/
    index.html        the lesson page (the video, when there is one, sits near the top)
    video.mp4         added by explain-it-my-way, only when a video was asked for
    poster.jpg
    sources.html      the numbered sources
    lesson.json       slug, title, summary, version, date, length, chapters, sources
    _make/            facts, lesson script, video script, captions, scene source; no reader page links here
```

Paths are relative, so the folder works opened directly, zipped or served. Pages load `design.css` and the fonts only from `../_assets/`, never from the web. To share a lesson outside the repo, zip the reader files and leave out `_make/`; readers get `sources.html`, not the facts notes. Add `_make/narration/` and `_make/frames/` to the project's `.gitignore`; renders rebuild them. A new version replaces files in place and bumps `version` in `lesson.json`.

## 5. Check the page

Run each, and fix what fails:

1. `python3 -I scripts/measure.py prose PAGE` and `... svgs PAGE`: `fail` list empty and `fills_literal` empty for every SVG; one SVG per lesson that names a diagram, each `viewBox="0 0 960 H"`.
2. Extract the visible text to a file and run `node ~/.claude/scripts/writing-check.js FILE`; fix flags in prose (diagram labels joined into one line are not prose).
3. Give the page text alone, diagram labels included, to a fresh sub-agent. Ask it to explain each transformation step by step and to quote every sentence where it had to guess. Fix each gap.
4. Open the page with the ego-browser skill and check the console is empty. Screenshot the map and every lesson in both themes, and look at each screenshot.

Done when all four pass and every screenshot has been looked at. Report the page path, the facts file path and the not-confirmed list.
