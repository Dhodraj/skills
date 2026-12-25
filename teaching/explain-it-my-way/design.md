# Design

Colours, the Space Grotesk font and the light and dark themes come from `assets/design.css`, which every page skill shares. Do not edit that copy. It is copied from `writing/page-it-my-way/design.css` in the skills repo, and a change there reaches every page skill. This file holds only what is this skill's own. `assets/example-prompt-caching.html` shows both in use.

## Colour

Use the role tokens of `design.css` and no fixed colours, so a page works in both themes. Light is the default; the theme button switches to dark.

| Use | Token |
|---|---|
| page background | `--page` |
| cards, diagram frames | `--surface` |
| code, hover, raised cells | `--track` |
| dividers | `--line` |
| frames, diagram strokes | `--line-strong` |
| headings | `--heading` |
| diagram labels, card titles | `--text` |
| paragraphs | `--text-mute` |
| meta lines, notes | `--text-faint` |
| "this is the point": progress, focus | `--accent` |
| links | `--link` |
| primary button | `--strong` with `--on-strong` text |

Status pairs, line over fill:

| Meaning | Line | Fill |
|---|---|---|
| good, hit, reused | `--good` | `--good-fill` |
| cost, write, new | `--warn` | `--warn-fill` |
| broken, miss | `--bad` | `--bad-fill` |
| information | `--info` | `--info-fill` |

Lesson zones colour their label: Start here `--group-5`, Under the hood `--group-3`, Money `--warn`, Breaks `--group-4`, Check `--group-1`.

In SVG, write a colour as `fill="var(--good)"` or `stroke="var(--line-strong)"`.

## Type

- Sans: Space Grotesk, as `var(--font)`. Mono: JetBrains Mono, as `var(--font-mono)`, for labels, code chips and K,V-style cells.
- Body 15px, line height 1.6. Titles 32px, weight 600, letter spacing -0.02em. Most labels 13px. Meta labels mono 11px uppercase.
- Weight 600 is the only bold.

## Space and shape

- Spacing steps 8, 12, 16px. Radius 6, 8, 12px; pills full.
- No shadows.
- Page max 1280px; side nav 220px sticky; 48px gap; paragraphs end at 75ch.
- Under 900px the nav folds to a toggle; under 520px the map is one column.

## Components

- **Map**: bento grid of lesson tiles, 6 columns, 1px gaps on `--line-strong`; each tile shows zone, title, "NN · N min".
- **Lesson**: meta line, h2 as a claim or question, content, pager.
- **Bottom-line card**: `.bluf`, 2px top border in the zone colour, about 19 words.
- **Stat tile**, **tag pill**, **note line**, **code chip**.
- **Theme button** at the top of the side column.
- One lesson on screen; arrow keys move; progress marks in localStorage.

## Fonts offline

Pages load `design.css` and the fonts from `../_assets/`, never from the web.

## Video

A video uses dark colours close to those of `design.css` on a 1920x1080 frame. It has a `--page` background, `--text` captions in Space Grotesk, status pairs for hit and miss, and mono for cells. `assets/video-revideo/src/theme.tsx` holds them as constants, which the sync script does not update.
