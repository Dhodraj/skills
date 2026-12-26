---
name: explain-it-my-way
description: Explainer video on how something works, narrated in the user's own voice, the mechanism drawn in motion on one worked example. Use when the user asks for a video on how something works. A course of lesson pages is build-a-course.
---

# Explain it my way

The output is one explainer **video**. It teaches the mechanism at full depth, in the house look. When there is a course, its diagrams are brought to motion. The video is built around the viewer's dopamine loop: stakes, the big question, then the head fake. The length is whatever the narration needs, under 5 minutes per video.

## Start from the mechanism and its facts

When a build-a-course course covers the topic, at `docs/explained-my-way/<topic>/`, start from its `_make/` facts file and lesson script. Otherwise do steps 1 and 2 of `../build-a-course/SKILL.md`: find the mechanism, and collect facts from primary sources. Save the facts file in the video's `_make/` folder.

When there is a course, save the video in its topic folder. Show the video near the top of that folder's `index.html`, and bump `version` in its `lesson.json`. Otherwise ask the user where to save it. Give that folder a `_make/` folder for the facts, scripts, captions, scene source and frames. In a repository, add `_make/frames/` to its `.gitignore`.

Done when four things are written down: the engine, the worked example, the naive model and where it lives for the viewer. Every claim has a fact number or an *inferred* tag.

## The goal: the dopamine loop

Every video is built to run the viewer's dopamine loop, the brain's reward-prediction cycle, and to run it more than once:

1. **Anticipation.** A stake and an open question create uncertainty about a reward the viewer wants. Dopamine neurons ramp up while the outcome is uncertain.
2. **Prediction.** The viewer forms a guess: the tempting wrong answer.
3. **Prediction error.** The guess breaks and the real answer turns out better than expected. Dopamine neurons fire on an outcome better than predicted, and this signal drives learning.
4. **Next loop.** Each answer opens the next, smaller question, so the loop runs again inside the video: every beat either raises a question or pays one off.

Stakes, the big question and the head fake are the three moves that run this loop. Dopamine drives *wanting* to know, so the payoff must be real: every stake true, every question answered by the end.

## Write the explanation first

1. **Concept inventory.** List every mechanism claim, one row each, with its fact number: the course's under-the-hood lessons when there is a course, else every step of the worked example from the raw input to what the viewer sees. This list is what the video must teach.
2. **Explanation script.** Write the whole explanation in whole plain sentences, complete and in the course's lesson order when there is a course, before any story beat. Tell the worked example as one job, in the Follow one job style (`~/.claude/styles/follow-one-job.json`). If the user is in the chat and did not confirm it for the course, tell it to them there. Then render nothing until they say it matches their picture. Each chapter opens where the last one ended. Leave out version numbers and release details unless the lesson is about them.
3. **Story pass.** Split the explanation into chapters of 60 to 90 seconds, each with its own question and a loop every 6 to 10 seconds inside it, and wrap the stake, big question and head fake around the whole. This pass adds beats; it never removes an explanation step.
4. **Coverage matrix.** Map each inventory row to the captions that teach it. The script is done when every row has a caption.
5. **Sync.** While a caption is spoken, the frame shows the same step: the diagram moves with the words.

Each chapter opens with a one-second title card that shows the chapter's open question, never its answer ("Does it store your chat?", not "What is actually stored"). At about 150 words a minute, a topic that needs more splits into parts, each its own video with its own stake.

## The beat sheet

The structure is the user's: **stakes**, then the **big question**, then the **head fake**, run as a chain of loops. Write the beat sheet as a table before any code. Columns: seconds, loop, caption (spoken), what is on screen. The template below is the first minute; later chapters repeat rows 20-52 at the same pace.

| Seconds | Loop | Purpose |
|---|---|---|
| 0-5 | 1: stake | The viewer's own number, true and specific, moving on screen. |
| 5-10 | 1: big question | The question the whole video answers, with the size of the prize. |
| 10-20 | name and ground | Name and ground (see Loop craft). |
| 20-30 | 2: guess and reveal | The naive model shown as if right, then broken; with no real naive model, an open question instead. The head fake begins: the reveal leads into the mechanism. |
| 30-42 | 3: question and reveal | A question the reveal raised, answered by the mechanism on the worked example in motion. |
| 42-52 | 4: cliffhanger and reveal | A danger named, then shown, with its fix. |
| 52-58 | payoff | The opening number again, now explained. |

The **head fake** is Randy Pausch's idea. The viewer thinks they are learning one thing, such as cutting a bill. They actually learn the deeper one: the mechanism. It is not a plot twist.

## Loop craft

A loop is one question, the viewer's guess, and a reveal that breaks the guess or answers the open question. One loop runs the dopamine cycle once; a video runs it four or five times.

- **Stake from the viewer's own world.** Measure it where you can: their usage, their bill, their error count. A number about someone else is not a stake.
- **Name it, then ground it, right after the big question.** Say the mechanism's real name and where it lives in the viewer's own tool ("Prompt caching is built into Claude."). Then show where its input comes from in their own workflow ("Every turn, Claude re-sends the whole chat: what you typed, and what it wrote back.") and what exactly is kept ("the maths it did on every word: a key and a value"). The mystery lasts one loop; the depth comes after.
- **A real question, as a situation.** Put the viewer in a concrete case they can picture and bet on, with a yes/no or pick-one answer. Show every object the question names on screen before the question. The question never gives away its answer ("why can't it..." already says it can't) and never uses a term the video has not shown yet. A rhetorical question opens no gap.
- **Every caption passes the cold read**: a viewer who saw only the frames before it understands it. Name the thing ("the maths it already did on your words"), not a label for it ("its maths").
- **Make them bet on a real belief.** Use a guess only when a smart newcomer would hold it: the naive model. Show it as if it were right for a beat, then break it. Never invent a guess nobody holds to fill a beat; ask an open question instead. The reveal must contradict the guess; a reveal that confirms it fires nothing.
- **A new question within seconds of each reveal.** The middle of the video is loops, never a lecture.
- **One cliffhanger before the payoff**: name a danger, then show it.
- **Close every loop and end on the opening number**, now explained.
- Each caption is one whole sentence in plain English, at most 16 words. Rewrite a longer line as two whole sentences; never cut a thought in two. Each caption says exactly what the voice says. `python3 -I scripts/captions.py check FILE` must return an empty `fail` list.
- Pace the loop by the content: no study fixes a payoff every N seconds, and an open question helps only until it is answered, so answer every question the video opens.

## Engine: Revideo

Build with Revideo (MIT). `assets/video-revideo/` holds a working project to copy: `src/theme.tsx` (tokens, fonts, caption), `src/scenes/caching.tsx` (a full beat sheet with narration), `src/scenes/breaks.tsx` (a reusable card scene), `render.ts`.

- Render in the workbench `~/.local/share/explain-it-my-way/video-workbench/`. On first use, ask the user, then copy `assets/video-revideo/` there and run `pnpm install`; `pnpm-workspace.yaml` lists the packages allowed to run build scripts and patches Revideo's audio mix. Every later video reuses that install.
- Every render script starts with `process.env.DISABLE_TELEMETRY = 'true';` (Revideo otherwise sends usage events to PostHog); the samples do.
- Per video, add files beside the samples and leave the samples untouched: `src/scenes/<topic>.tsx`, `src/project-<topic>.tsx` and `src/render-<topic>.ts` (copy `caching.tsx`, `project.tsx` and `render.ts` and rename), plus `src/<topic>-captions.json` (copy `captions.json`), which the scene and the narration both read. Run `pnpm exec tsx src/render-<topic>.ts`; output goes to `output/<topic>.mp4`.
- Frame grabs use `ffmpeg -y`, which overwrites, so the workflow deletes nothing and needs no permission prompt. Finish with `ffmpeg -y -i output/<topic>.mp4 -c copy -movflags +faststart <folder>/video.mp4`, so it starts playing before it has fully downloaded, then save a poster frame from a beat whose numbers have settled, not mid-animation. Put frames in `<folder>/_make/frames/`, where `<folder>` is the save folder chosen above.
- Fonts come from `@fontsource/space-grotesk` and `@fontsource/jetbrains-mono`; Chrome from `$HOME/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell` through the puppeteer option; the sample `render-*.ts` files name build 1255, so set the build number that `ls ~/Library/Caches/ms-playwright` shows.
- Render with Revideo's bundled ffmpeg: Homebrew ffmpeg fails its silent-audio step.
- A node that must draw over others needs `moveToTop()`; a `Txt` bound to a signal can go blank, so drive changing numbers with `tween`.

## Narration

Make one clip per caption in the user's own voice. Run in the workbench, outside any sandbox, because the script needs the GPU and uv's cache:

```bash
uv run --script <this skill's folder>/scripts/narrate.py src/<topic>-captions.json <topic> public
```

It writes `public/<topic>-beat-N.wav` (the topic prefix keeps videos from overwriting each other's clips). A speech recogniser listens to every clip, and the script reads a misheard one again, up to 5 times. Narration is done when the script prints its JSON and every clip in `check` is settled:

- `heard` differs only in spelling or number form → keep the clip.
- A word is wrong, missing or extra → reword the caption and run `--only N` again. If the word must stay, such as a product name, tell the user which clip to listen to.
- The script stops before the JSON → do what its message says. `public/` can now mix old and new clips, so run the same command again before you render. If the voice is missing or memory stays low, tell the user and wait.

Keep `~/voice-samples/` and the clips on this machine, out of every repository and upload. Use the voice only for the user's own videos.

Add each clip as an `<Audio>` node with the path `/<topic>-beat-N.wav`, read its length with `getDuration()` after a short `waitFor`, and let that length set the beat and its caption.

Every caption obeys the facts file: a fact marked *inferred* is said as inferred ("likely", "can"), never as certain.

## Check the video

Cold viewer: give a fresh model only the caption transcript and the frames, in an otherwise empty folder. Ask it 3 to 5 questions that make it retrieve the mechanism; use the course's check-yourself questions when there is a course. Every answer it cannot give marks a gap in the video; fix the script and render again.

Then probe and grab frames: `ffprobe -v error -show_entries format=duration:stream=width,height,codec_name -of compact OUT`, then one frame per beat with `ffmpeg -y -ss T -i OUT -frames:v 1 beat-N.png`, where T is the beat's middle: beat N starts at the scene's start offset plus the clip lengths and per-beat padding of all earlier beats. A beat with several visual stages gets one frame per stage; look at every frame: caption readable, the visual matches its beat.
