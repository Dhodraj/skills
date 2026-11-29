# Fix the words

**Entry.** The change touches only documents, records, comments or wording, and no behaviour changes. This covers any document, diagram, sheet or message for people, in the repo or outside it. A rule, skill, hook, prompt or setting is behaviour: route it to `just-do-it` or `find-the-shape`.

## Steps

1. `keep-a-wiki`: read the index before you decide what goes where. Skip if the repo has no `docs/wiki/index.md`.
2. `to-adr`: when a structural decision is being recorded. Skip unless the text records one.
3. `technical-writing`: shape the text. Skip for a one-line fact or date.
4. Search the repo for every name, number, decision ID and claim the text states, and check each at its source. Fix every other document the change makes wrong in the same piece of work.
5. Save the text you wrote in a file and run `node ~/.claude/scripts/writing-check.js FILE` on it. Fix what it flags.
6. Open the output as the reader will: the rendered page, diagram, sheet or message. Skip for a plain-text file in the repo.
7. `commit`. Skip when nothing in the repo changed.
8. Send only after the user confirms, then read the sent item back from where the reader gets it. Skip when nothing goes out.

## Exit check

- The writing check is clean.
- Each name, number and record ID in the text was found at its source by a search you ran.
- Every link resolves.
- The output was opened as the reader sees it, and anything sent was read back from where it landed.

## Route back

- The text shows that code, configuration or an instruction must change too: route again, with the doc change as part of that work.
