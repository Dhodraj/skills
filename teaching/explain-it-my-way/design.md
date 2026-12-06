# Design

Every page and video uses these tokens and nothing else. `assets/tokens.css` holds them as CSS custom properties; `assets/example-prompt-caching.html` shows them in use.

## Colour

Dark only.

| Token | Value | Use |
|---|---|---|
| `--ground` | #0A0B0D | page background |
| `--surface` | #0F1114 | cards, diagram frames |
| `--surface-raised` | #111318 | raised cards |
| `--line` | #1E2127 | dividers |
| `--line-strong` | #2C3038 | frames, diagram strokes |
| `--text` | #EDEEF0 | headings, diagram labels |
| `--text-secondary` | #A3A8B0 | paragraphs |
| `--text-tertiary` | #868C96 | meta lines, notes |
| `--accent` | #5FB3AA | "this is the point" |

Status pairs, line over fill:

| Meaning | Line | Fill |
|---|---|---|
| good, hit, reused | `--ok` #7BD88F | `--ok-fill` #16301F |
| cost, write, new | `--warn` #F2C46D | `--warn-fill` #332A16 |
| broken, miss | `--bad` #FF8A80 | `--bad-fill` #3A1B1A |
| information | `--info` #8AB4F8 | `--info-fill` #15213A |

Lesson zones colour their label: `--story-1` teal, `--story-2` blue, `--story-3` violet, `--story-4` amber, `--story-5` coral.

## Type

- Sans: Space Grotesk. Mono: JetBrains Mono, for labels, code chips and K,V-style cells.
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
- One lesson on screen; arrow keys move; progress marks in localStorage.

## Fonts offline

Pages load the two fonts from `../_assets/fonts/` as woff2, never from the web.

## Video

Same tokens on a 1920x1080 frame: `--ground` background, `--text` captions in Space Grotesk, status pairs for hit and miss, mono for cells.
