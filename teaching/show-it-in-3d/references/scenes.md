# Writing page.json and scenes.js

`assets/example/` uses everything below except `svg`, `notes` and `pages`.

## page.json

Page: `title`, `kicker` (the line above the title), `answer` (the main point in one or two sentences) and `sections`. For a set of pages in one folder, add `pages`, a menu of `{label, href}`.

Section: `id`, `nav` (short menu name), `title`, `say`, and a table. Optional: `notes` (a list of lines under the section).

- 3D section: add `picture` (what the object shows, for a reader who cannot see it) and `sizes`.
- Flat drawing: add `svg`, a file name in the source folder.
- Table alone: add neither.

Table: `head` and `rows`. Each row has `cells`, plus:

| Field | Meaning |
|---|---|
| `key` | ties the row to the part with this key |
| `value` | the number that the part's size shows |
| any other name | extra data for the scene, such as a second amount |
| `from`, `to` | the row is a step; a dot travels between these two parts |

`views` puts buttons above the object: `{id, label, table}`. A view without its own table uses the section's table. Rows in different views share a `key` when they describe the same part.

## scenes.js

```js
scene('section-id', s => { ... }, { yaw: .6, pitch: .5 });   // the last argument is optional: the first camera angle
```

`shape` makes objects centred on their own origin: `box(w, h, d, colour)`, `glass(w, h, d, colour)`, `cylinder(r, h, colour)`, `cone(r, h, colour)`, `ball(r, colour)`, `ring(r, thickness, colour)`, `tube(points, r, colour)`, `arrow(points, r, colour)`, `group(...objects)`. `at(object, x, y, z)` places one. Colours: navy, blue, sky, green, violet, amber, red, grey, white. The pointer and the travelling dot are amber, so keep amber for rare use. `THREE` is there for any other shape.

| Call | Does |
|---|---|
| `s.part(key, object)` | draws the object for the rows with this key; label and tooltip come from the table |
| `s.part(key, object, {label: false})` | the same without a label; `{minor: true}` hides the label on a phone |
| `s.add(object)` | draws something that has no row, such as a road |
| `s.floor(w, d)` | a floor with its top at height 0 |
| `s.rows` | every table row of the section |
| `s.size(row, longest)` | a length in proportion to `row.value`; the section's largest value gets `longest` |
| `s.label(text, [x, y, z])` | extra text at a point or above an object |
| `s.onView((view, rows) => ...)` | runs once for each view at the start, then at each button, with that view's rows |
| `s.move(object, x, y, z)`, `s.show(object, yes)`, `s.tint(object, colour)` | what a view changes |
| `s.onFrame((t, dt) => ...)` | motion that carries meaning; it stays off under reduced motion |

- Take every size and count from `s.rows`, so the object cannot differ from its table.
- An object that shows an amount stands on the floor: give it `y = height / 2`.
- Inside `onView`, set every part that any view changes, since the reader can press the buttons in any order.
- The camera frames everything that any view shows. A far-away object makes the rest small.

## When the check fails

| Message | Fix |
|---|---|
| labels touch | move the parts apart, turn the first camera angle, shorten the row's first cell, or drop a minor label |
| a row does not point at its part | the pointer above the part is hidden; lower what stands in front, or turn the first camera angle |
| a part cannot be seen | turn the first camera angle, or make what covers it `glass` |
| the picture does not hold still | move objects with `s.move` or `s.onFrame`, not with timers |
| the button changes nothing | make the view change the object, or remove the view |
