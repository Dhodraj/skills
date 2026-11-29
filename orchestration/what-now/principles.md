# Code principles

Check the index below. Before you apply or cite a principle, read its skill in full. In the reply, name each principle that changed a decision and what it changed. If the repo maps the principles to its own code, follow that mapping.

| Principle skill | Apply when |
|---|---|
| `principle-model-the-domain` | Writing stateful logic, or code that branches a lot or repeats a shape across files. States and moves live in one structure as data. |
| `principle-type-system-discipline` | Designing types or a signature. Values that mean different things get distinct types. |
| `principle-boundary-discipline` | Data enters: requests, files, env vars, tool or model output. Validate there; inside, trust the types. |
| `principle-make-operations-idempotent` | A write, command or loop that can run twice or stop halfway. It converges on the same end state. |
| `principle-fix-root-causes` | Debugging. Fix the first wrong step, not where it showed. |
| `principle-subtract-before-you-add` | Adding or reshaping code. Add only what the task asks; a second way to do one thing replaces the first. |
| `principle-minimize-reader-load` | Code is hard to trace. A reader finds where a value comes from in one hop. |
| `principle-test-behavior-not-implementation` | Writing or keeping a test. Check what the user sees, and prove the test fails without the change. |
| `principle-prove-it-works` | Before you call it done. Report a check only with the command you ran and its output. |
