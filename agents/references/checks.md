# Checks (generic, every project)

Rules for how work is checked. Nothing here names a project. Project facts live in the workspace `CLAUDE.md` (principles), the `.shinobi/` folder the principles name (`lessons.md` ledger, `repos/<repo>.md` (repo specifics). If one of those is missing, stop and tell the Hokage to run `/shinobi-learn`.

## Where work comes from

Work starts from the Hokage's requirement; there is no ticket tracker. Wherever these files say "ticket", read it as the approved `spec.md` in `docs/feature/<date>-<slug>/`, or, on the small-fix path, the requirement text in the brief. The `## Requirement` quote in `reference.md` is what the Hokage actually asked for: if the spec drops or changes part of it without saying so, that is a finding. Give files and branches a plain slug, with no ticket ID.

## Ground truth order

When sources disagree, the higher one wins, and a disagreement **stops the work** and goes to the Hokage. Never silently follow the ticket.

1. Live config and live QA/prod data (read-only).
2. The plan and decision docs the project names as authoritative.
3. The ticket.
4. The code and its tests (they show what is built, not what is right).

## Checks

- **Reconcile first.** Compare the ticket with the project's plan docs and invariants before planning. A contradiction makes the ticket "not fine" and goes to the Hokage.
- **Clause audit.** Split every sentence of the ticket/spec into numbered clauses ("send A and B" is two). Each clause maps to a file and a test and is marked done / partial / missing. `partial` or `missing` blocks.
- **Claims about live behaviour need evidence.** "Matches the live config", "the field is filled", "same as prod" need the command and its output in the PR or review. Unrun claims are unverified, not true.
- **No self-referential tests.** A test that compares code with its own copy proves nothing about whether the design is right. Check against a committed export of the live source instead.
- **Paired values need a same-source test.** If one payload carries values that must agree (estimate and valuation, price and date), a test fails when they come from different sources.
- **"Pre-existing" does not downgrade** a risk the PR newly exposes (new sync, new endpoint, new reader).
- **"Confirm in QA" is a task, not a note.** Do it, or the finding blocks.
- **An ignored scope, asset type or category is a break**, not a minor note. Do not fix a bug by skipping a category; fix the one place all callers route through.
- **Writer protection.** For every field new code persists, list every other writer of that document (webhooks with passthrough schemas, generic PUT/PATCH, migrations) and confirm none can overwrite it. A guard that falls silent (returns without a log) when a stored value blocks it is also a finding.

## Reading live data

- Read-only only: find, GET, explain. Never write, never touch production. Where credentials live is stated in the project principles; never paste a credential into a file, PR, ticket or reply.
- Agents without a shell (itachi, kakashi, tobirama) cannot run live checks. They require recorded command-and-output from an agent that can (hashirama, tsunade, orochimaru) and block when it is missing.

## Lessons ledger rule

When a human reviewer finds something your own output did not, say so in your return. The Hokage records it with `/shinobi-lesson`. A lesson without a check (test, lint or one rule line here or in the project principles) is not recorded.
