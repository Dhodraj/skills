# Dig it up

**Entry.** The user asks for research, or the answer rests on outside sources that one doc lookup does not settle. Examples: what others built, which option wins, how a field does something.

Do exhaustive research on web, and assume everything is false. Don't be biased from the results, but use it as inspiration to really deeply think through the problem and get to your own conclusions.

Change no file in the repo, except a report the user names a place for.

## Steps

1. Write the question and the user's goal in their words as the first todo item. Judge every source and finding against that goal. Treat example categories or labels the user gives as hypotheses to test, not as the answer's structure.
2. Think first. Before any search, write your own answer, the reasoning behind it, and what would prove it wrong. Keep it, so the sources test it and do not replace it.
3. Split the question into parts that can be researched apart. Run `who-builds`, then start one background agent per part with `research`. Each brief names the file its result goes to, outside the repo unless the user chose the repo. It also says that the agent's final message is not the result.
4. Search wide, with WebSearch in extended mode where it is available: several queries per part, phrased by people who disagree. Read primary sources: specs, source code, vendor docs, papers, data. Treat a blog, forum, vendor benchmark or another model's answer as a claim to check, not a fact. A source the tools cannot reach is "not searched", never "nothing found".
5. Treat every claim as false until its own evidence holds it up. For each claim the conclusion uses, record the source, its date, its sample size or version, and whether it was measured, read or inferred. A claim that something does not exist needs the widest search, and gets "not found in <where searched>".
6. Argue against the result. For each finding the conclusion rests on, look for the strongest source against it. When two options compete, have a fresh agent compare them blind, labelled A and B, with no hint of which you prefer.
7. Reach your own conclusion. Compare it with the answer from step 2: say what changed your mind and what did not. Name each place where you disagree with the sources, and why. Where the evidence qualifies the user's goal, keep the goal by name in its best-supported form and put the overstated part in one limits line.

## Exit check

- Every part of the question has a result file, or is named as not done.
- Each claim in the conclusion cites a URL that was read, a file and line, or a command and its output, with its date.
- Each item the user named appears by name in the conclusion.
- The reply opens with the conclusion, then the reasoning, then the evidence that would change it.

## Route back

- The conclusion calls for a change: route again, and carry the result files into the new playbook.
- A claim can be settled only by trying the tool: route to `poke-it-first`.
