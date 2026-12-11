# review

Skills for reviewing finished work before it is handed over.

## Model-invoked

A model-invoked skill starts on its own when the work matches its description.
You can also name it.

- [`tear-it-apart`](tear-it-apart/SKILL.md): review substantial work the way a
  staff engineer would. Builds a coverage matrix, runs a fresh reviewer,
  fixes what it finds and asks before each further round.
- [`check-the-instruction`](check-the-instruction/SKILL.md): test a change to
  CLAUDE.md, a rule, a skill, a hook, a setting or a permission before it is
  applied. A fresh reviewer returns the wording to apply.
- [`to-adr`](to-adr/SKILL.md): decide whether a decision is architecture,
  then interrogate it and write it as an architecture decision record. Product,
  convention and ops decisions go to the spec, rules or infra doc instead.
- [`see-the-change`](see-the-change/SKILL.md): turn a pull request, branch or
  commit range into one local page that sorts what changed into review cards,
  each with a picture and its proof, code last. A video on request.
  Example: [the page for commit 6eaa38b](https://dhodraj.github.io/skills/examples/see-the-change-6eaa38b.html).

## User-invoked

Run these by name. Their descriptions say to start them only when you do.

- [`tidy-the-instructions`](tidy-the-instructions/SKILL.md): sweep every
  instruction your agents load for limits a loader cuts, conflicts, repeats and
  twin skills. It reports each finding with evidence and applies only the fixes
  you pick, each one through `check-the-instruction`.

## Needs

- `check-the-instruction` uses `writing-for-agents` from
  [mstack](https://github.com/Dhodraj/mstack). When the change is a skill, it
  also uses the skill-writing playbook in `poteto-mode` from
  [pstack](https://github.com/Dhodraj/pstack).
- `tidy-the-instructions` reads the measured rows from
  `~/Agents-System/install.sh --check`. Without it, the skill runs only the
  judgement checks.
- `tear-it-apart` can use `interrogate` from pstack, for code where only
  findings proven by a run count. This is optional.

If a needed skill is missing, the calling skill does that step itself, tells
you which skill was missing, and installs nothing.

## Credits

`to-adr` interrogates a decision with the "Durable Decisions" framework by
Rushabh Doshi. The framework comes from Ficus Kirkpatrick's internal framework
and builds on ideas from Nikhil Chandhok.
