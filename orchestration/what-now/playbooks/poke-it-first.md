# Poke it first

**Entry.** The change depends on how an outside tool, vendor, platform or machine behaves, in a way that no doc, source file, test or run output in this repo or this session shows.

`implement` ends with `code-review`, which reads the repo's tracker setup: see the tracker line in `pin-it-down.md`.

## Steps

1. `research` for primary sources, or `context7:context7-mcp` for library docs where it is available. Read the vendor's current docs or code, not memory. For an upgrade, read the release notes between the two versions, and list each breaking change with its callers in the repo.
2. `prototype` as a probe: try the behaviour in a throwaway folder, temporary `HOME` or container, so nothing on this machine changes. Skip if step 1 settled the fact from the source code.
3. `wizard`. Skip unless a step needs a human, such as a login, a secret or a dashboard.
4. `implement`, which ends with `code-review`, or a direct edit when the change is small. Confirm with the user before a dependency install.
5. `commit`.

## Exit check

- The value was read back from the real system, such as `codex debug prompt-input`, an installer dry run or the settings file, not the value requested.
- The source's URL or file and the date read are in the record, the commit message or your reply.

## Route back

- The probe shows the tool behaves as expected, and the change is fully known: route to `just-do-it`.
- The probe shows our code is broken for a reason not yet known: route to `hunt-the-bug`.
- The probe shows the approach must change: route to `find-the-shape`.
