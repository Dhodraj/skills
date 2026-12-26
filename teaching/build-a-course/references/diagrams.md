# Diagrams

Every diagram is hand-written inline SVG inside its lesson. The example page shows each rule below in use.

## Frame

- `viewBox="0 0 960 H"`, width 100%, height H between 90 and 470.
- `role="img"` and an `aria-label` that says what the diagram shows in one sentence.
- One shared arrow marker defined once, outside the lessons (hidden lessons do not draw their markers).
- Label type from `../design.md`.

## Colour

Colours and status pairs are the role tokens that `../design.md` lists. Write them as `fill="var(--good)"` or `stroke="var(--line-strong)"`, so a diagram works in both themes. Never write a fixed colour.

## Kind by concept

| The lesson shows | Draw |
|---|---|
| a structure inside the engine (grid, tree, layers) | the real structure on the worked example: every cell or node of a small case, a bracket naming the part that matters |
| two inputs that share or differ | aligned rows, shared cells in the good pair, the first difference marked with a dashed line and a label |
| a rule or algorithm | a decision flow: start, one question per diamond, one outcome box per branch |
| time (lifetime, retries, order) | lanes with a time axis; each event a dot or box on its lane |
| parts of a whole, a cost split | one stacked bar per case, segments labelled with their value |
| counts by category | horizontal bars, value at the bar end |
| a pipeline | boxes left to right joined by arrows, each box a named stage |
| ways it breaks | a strip of cards, each with the cause on top and the fix below |
| a two-axis choice | a scatter with labelled axes |

## Check by eye

After the screenshot: every label sits inside its box, no text overlaps a line, every arrow ends at the thing it names, and the diagram reads correctly with the paragraph above it covered.
