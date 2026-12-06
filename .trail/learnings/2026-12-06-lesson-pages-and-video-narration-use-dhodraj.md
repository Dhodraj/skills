---
title: "Lesson pages and video narration use plain whole sentences, not caveman style"
author: Dhodraj
date: 2026-12-06
branch: main
id: l-b2dec8d7
scope: repo
status: active
src: agent
touches:
  - teaching/explain-it-my-way/SKILL.md
  - teaching/explain-it-my-way/assets/example-prompt-caching.html
  - teaching/explain-it-my-way/assets/video-revideo/src/captions.json
  - teaching/explain-it-my-way/references/video.md
  - teaching/explain-it-my-way/scripts/measure.py
---

## Decided
Teaching output from explain-it-my-way is written in plain English and whole sentences. Short text comes from measured limits instead: at most 20 words a sentence and 2 sentences a paragraph on pages, and one sentence of at most 16 words per video caption. The user asked for this on 2026-12-06 after the prompt-caching video broke its sentences ("Same contract. You only changed one word at the top. Still cached?").

## Tried and ruled out
Caveman style for pages and captions. Spoken aloud it sounds broken, and cutting a caption at 12 words split one thought into two lines.
A fixed "tempting wrong guess" beat. With no real misconception it produced a straw man ("Surely yes. The contract did not change."). A guess is now used only when a newcomer would really hold it; otherwise the loop opens with a question.

## Watch out
The template page and the sample captions are copied by every new lesson, so their sentence style spreads. Keep them passing the checks below.

In the code: teaching/explain-it-my-way/scripts/measure.py (prose and captions modes), SKILL.md line 43, references/video.md Loop craft.
