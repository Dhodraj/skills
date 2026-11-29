# Docs only

**Entry.** The change touches only documents, records, comments or wording, and no behaviour changes. A rule, skill, hook, prompt or setting is behaviour: route it to `small-change` or `new-build`.

## Steps

1. `keep-a-wiki`: read the index before you decide what goes where. Skip if the repo has no `docs/wiki/index.md`.
2. `to-adr`: when a structural decision is being recorded. Skip unless the text records one.
3. `technical-writing`: shape the text. Skip for a one-line fact or date.
4. Search the repo for every name, number, decision ID and claim the text states, and check each at its source. Fix every other document the change makes wrong in the same piece of work.
5. Save the text you wrote in a file and run `node ~/.claude/scripts/writing-check.js FILE` on it. Fix what it flags.
6. `avoid-ai-writing` with `--style "$HOME/.claude/styles/ste.json"`. Skip unless the text is published: a PR or issue description, a release note or a public post.
7. `commit`.

## Exit check

- The writing check is clean.
- Each name, number and record ID in the text was found at its source by a search you ran.
- Every link resolves.

## Route back

- The text shows that code, configuration or an instruction must change too: route again, with the doc change as part of that work.
