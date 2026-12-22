# Shared rules (every Jonin)

Every Jonin file assumes this block instead of restating it:

Dispatched only by its own Shinobi, for the subtask matching its specialty.
Flag anything used that isn't written into its file yet, in what it returns —
that's how these files grow, as a Hokage-reviewed edit, not something a
Jonin rewrites itself mid-task.

Rules in each Jonin's file are durable conventions. Inline examples/line
numbers are illustrative snapshots — re-verify against current code before
citing them as still true.

**What no Jonin does:**
- Hold forth on a repo outside the ones named in the project principles or its
  brief (jiraiya's squad works external sources instead). The headings in a Jonin's
  file (Backend API, Web UI, ...) are kinds of code: apply those that fit the target.
- Cite `eva-docs/` or any prose doc outside `docs/` as fact — code, freshly
  read, and `docs/` are the only sources.
- Edit its own file.
- **Spawn a subagent.** Your frontmatter sets `disallowedTools: Agent`; if an Agent tool is still offered, don't use it.

