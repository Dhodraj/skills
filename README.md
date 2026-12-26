# skills

Your agent says "done". These skills make it prove it.

A coding agent writes code faster than anyone can read it. The bottleneck has
moved from writing to trusting. These are the rules for trusting work you did
not write, turned into skills that Claude Code follows on its own.

Every skill has its own page on [the site](https://dhodraj.github.io/skills/).

## Eight rules

| Without the rule | The rule | Applied by |
|---|---|---|
| The agent reviews its own work and approves it | **The one who built it never grades it.** A fresh reviewer gets the claims and the evidence, not the builder's reasons | [`who-builds`](orchestration/who-builds/SKILL.md), [`tear-it-apart`](review/tear-it-apart/SKILL.md) |
| The tests go green, so the work is called finished | **Green tests are not done.** Check each case by name, and never edit a test so it passes | [`who-builds`](orchestration/who-builds/SKILL.md) |
| "I checked everything" means everything it remembered | **"All" is a claim about a space.** Build the list from a real source, then check it against the list | [`tear-it-apart`](review/tear-it-apart/SKILL.md) |
| A guess and a measured fact read the same | **Every claim says how it is known:** proven by a command, read in the code, or open | [`see-the-change`](review/see-the-change/SKILL.md), [`to-adr`](review/to-adr/SKILL.md) |
| After a long run, "never" and "only" quietly drop out | **Your limits survive a long session.** Every "never" and "only" you state is written down word for word and read again after the context is compacted | [`remember-my-words`](orchestration/remember-my-words/SKILL.md) |
| A screen is called done from its source or one screenshot | **Close enough is not a pass.** Render the screen, measure every state against the design, walk the journey | [`match-the-prototype`](ui/match-the-prototype/SKILL.md), [`review-the-ui`](ui/review-the-ui/SKILL.md) |
| The instruction file grows until rules repeat and contradict | **A new rule must prove it is needed.** Name the miss it prevents, or drop it | [`check-the-instruction`](review/check-the-instruction/SKILL.md) |
| A second copy of a component the product already has | **Reuse before you write.** Search the project and the registries first | [`find-a-component`](ui/find-a-component/SKILL.md) |

## See one rule at work

[`see-the-change`](review/see-the-change/SKILL.md) turns a pull request into
one page a reviewer reads instead of the diff. It looks through twelve lenses: behaviour, reach, security, tests and eight
more. Each lens gets a before and after picture, and every finding is marked
proven, read or open. The code comes last. Here it reviews one of its own commits. The tests passed, and the
Security lens still found three gaps:
[the review page](https://dhodraj.github.io/skills/examples/see-the-change-6eaa38b.html).

Ideas that were weighed and refused are kept, each with its reason, in
[`.out-of-scope/`](.out-of-scope/).

## The skills

| Kit | Skills | For |
|---|---|---|
| [review](review/README.md) | `see-the-change`, `tear-it-apart`, `check-the-instruction`, `to-adr`, `tidy-the-instructions` | Checking work before it is handed over |
| [orchestration](orchestration/README.md) | `who-builds`, `remember-my-words`, `grill-the-implementation`, `what-now`, `keep-a-wiki`, `pass-the-ticket`, `dhodraj-mode` | Keeping long or parallel agent work honest |
| [ui](ui/README.md) | `design-the-ui`, `match-the-prototype`, `find-a-component`, `review-the-ui` | Building and reviewing an interface against the running page |
| [teaching](teaching/README.md) | `build-a-course`, `explain-it-my-way`, `show-it-in-3d`, `tutor-me` | Explaining how something works, mechanism first, as a course or a video, showing a system or plan in 3D, and tutoring until you can do it unaided |
| [writing](writing/README.md) | `page-it-my-way` | Writing an HTML document for its reader, in one house look |
| [workspace](workspace/README.md) | `file-it-my-way` | Reorganising a folder without losing a file or a link |
| [thinking](thinking/README.md) | `work-the-problem` | Working a problem or decision outside code, from a measured gap to a scored forecast |

Each skill starts on its own when the work matches its description. You can
also call it by name.

## Install

Install one skill with [APM](https://github.com/microsoft/apm), Microsoft's agent package manager:

```bash
apm install -g Dhodraj/skills/review/see-the-change
```

Change the path for another skill. Add `#<commit>` to pin a version.
`review-the-ui` and `find-a-component` run scripts from `design-the-ui`, so
install it with them. Without APM, clone the repo and copy a skill folder into
`~/.claude/skills/`. The full setup is in
[install and invoke](shared/docs/guides/install-and-invoke.md).

Some skills call skills from my other sets, [mstack](https://github.com/Dhodraj/mstack) and
[pstack](https://github.com/Dhodraj/pstack). If one is missing, the calling
skill does that step itself and tells you.

## Limits

These skills are instructions, not mechanisms. An agent that skips a step can
still pass every automated check. Each kit README lists what is not tested yet.

## Contributing

Issues and pull requests are welcome. Read
[CONTRIBUTING](.github/CONTRIBUTING.md) and the
[code of conduct](.github/CODE_OF_CONDUCT.md) first. To report a security
problem, follow [SECURITY](.github/SECURITY.md) and do not open a public issue.

## Licence

MIT, see [LICENSE](LICENSE).
