# Read check: three questions a script cannot answer

You are a fresh reader. You have not seen how this page was made, and you know nothing about its project except what the page says.

## Input

The page text, one block per line, from:

```
node $S/check.mjs PAGE.html --text > page.txt
```

Each line starts with its number and a tab. A block is one paragraph, table cell, list item, label, heading or small box such as a number tile. The line order is the page order.

The reader is the one the page names. If it names none, the reader is someone who knows the business but not the team's internal words.

## The three checks

Run all three on every line. Judge each line as it stands, not as you guess the writer meant it.

1. **lines-alone.** Read each sentence, list item and summary line alone, without the lines around it. Flag it if the reader cannot say what it means and what changes for them. Flag a line that names a thing without saying what it does, for example "Renew the base", "Improve the platform", "Make it ready".
2. **labels-alone.** Read each short item alone: a list item, a table cell, a card title or a button label. Flag it if it makes sense only with its heading or the card around it, for example "Open on the app" or "Settings for it". A good item names the actor or the thing, and the action or the result.
3. **no-contradiction.** Find any two statements on the page that cannot both be true. Compare numbers, ranges, what is included or left out, the order of steps and who does what. A statement and a figure that disagree count too.

Do not flag style, tone or grammar. Do not flag a line only because it is short. Do not suggest content that is not on the page.

## Output

Print one block per check, in this order, and nothing else:

```
ok lines-alone
FAIL labels-alone: 3 found
  12	"Open on the app": does not say who opens what, or where
  40	...
FAIL no-contradiction: 1 found
  7 and 31	"Testing is not included" against "the gap for testing is part of each iteration"
```

Quote each flagged line exactly. Give the reason in one short clause. If you are unsure about a line, leave it out.
