---
name: shinobi-lesson
description: Turn a human reviewer's finding that the shinobi chain missed into a recorded lesson with a check. Pass a PR as owner/repo#number or a URL; add --dry-run to write nothing.
disable-model-invocation: true
argument-hint: "<PR url or owner/repo#n> [--dry-run]"
---

Record what the chain missed on the PR in `$ARGUMENTS`. A lesson without a check is not recorded. Local only: never commit or push, never edit a team repo.

## 1. Gather

- Human review findings: `gh pr view <n> --repo <owner/repo> --json reviews,comments` and `gh api repos/<owner>/<repo>/pulls/<n>/comments`. Ignore bots (coderabbitai, cursor). Keep blocking findings: `CHANGES_REQUESTED` reviews and the comments behind them.
- The chain's own output for that PR: `review.md` and the adversarial-QA file in the review folder the project principles name (default `docs/pr-review/`). If none is found, say so and treat every finding as uncaught.

## 2. Compare

For each human finding decide **caught** (the chain's output states it, quote the line) or **missed**. Skip caught ones.

## 3. For each missed finding, draft one ledger line

`date · PR · what was missed · why we missed it · check`. First look in `.shinobi/lessons.md`, the principles file and `~/.claude/agents/references/checks.md`: if an existing check already covers it, say "covered by <check>, but not applied" and record that as the lesson instead of a new rule.

Pick the check, in this order:
1. **Mechanical**: a regression test or lint in the project repo. Draft it as text in your answer; do not write it into the repo (it lands through the normal build chain).
2. **Rule line**: one line, in the project principles under "Project checks" if project-specific, or in `~/.claude/agents/references/checks.md` if it would apply to any project.
3. **Reject**: no check can be named. Do not record it; tell the user why.

## 4. Confirm, then write

Show the drafted lines and checks in one message. With `--dry-run`, stop here. Otherwise wait for the user's approval, then write only the approved lines to `.shinobi/lessons.md` (newest first), and rule lines to the files named above. If the ledger now has more than 30 entries or the principles file more than 120 lines, say so and suggest which to merge or drop. Run `python3 ~/.claude/agents/bin/shinobi-check` and fix every FAIL.

Finish with: findings caught, findings missed, lines written, checks proposed.
