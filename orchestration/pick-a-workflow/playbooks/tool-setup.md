# Tool setup

**Entry.** The change rests on how an outside tool, vendor, platform or machine behaves, and nobody has checked that yet.

`implement` ends with `code-review`, which reads the repo's tracker setup: see the tracker line in `new-feature.md`.

## Steps

1. `research` for primary sources, or `context7:context7-mcp` for library docs where it is available. Read the vendor's current docs or code, not memory.
2. `prototype` as a probe: try the behaviour in a throwaway folder, temporary `HOME` or container, so nothing on this machine changes. Skip if step 1 settled the fact from the source code.
3. `wizard`. Skip unless a step needs a human, such as a login, a secret or a dashboard.
4. `implement`, which ends with `code-review`, or a direct edit when the change is small. Confirm with the user before a dependency install.
5. `commit`.

## Exit check

- The value was read back from the real system, such as `codex debug prompt-input`, an installer dry run or the settings file, not the value requested.
- The source's URL or file and the date read are in the record, the commit message or your reply.

## Route back

- The probe shows the tool behaves as expected, and the change is fully known: route to `small-change`.
- The probe shows our code is broken for a reason not yet known: route to `bug-fix`.
- The probe shows the approach must change: route to `new-build`.
