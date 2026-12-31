# Shinobi mission: orchestrated build, verify and learn

Status: draft for the Hokage's review · 2026-12-22

## Goal

One command takes a requirement in plain words to verified work that is ready to land. The Hokage approves the plan and the landing. Everything between runs on its own, or stops with a specific question.

All project work will run through this, so three properties matter more than speed:

1. **No agent has the last word on its own work.**
2. **"Done" is decided by commands that ran**, not by an agent's report.
3. **The fleet gets measurably better.** A prompt change is kept only if it catches more, or costs less without catching less.

## What is broken today

Read from the repo and local settings on 2026-12-22. The mission cannot be reliable until these are fixed.

| # | Problem | Evidence | Fix |
|---|---|---|---|
| F1 (fixed) | kakashi and tobirama must write `reference.md`, `spec.md` and `plan.md` but have no Write tool | `tools:` in both files | Add `Write`, limited by prompt to their docs lane |
| F2 (fixed) | kakashi must run `graphify query` but has no Bash | `tools:` and Skills section | The orchestrator runs the query and passes the output in the brief |
| F3 (fixed) | `mattpocock-skills` is disabled, yet tsunade, itachi, jiraiya and minato list its skills as REQUIRED | `~/.claude/settings.json` | Enable it, then re-check each skill from a subagent |
| F4 (fixed) | `ui-ux-pro-max` is disabled but hashirama relies on it for UI work | same | Enable it, or drop the reference |
| F5 (fixed, except GitHub) | The MCP servers the agents name are configured only inside this repo | `.mcp.json` here; the user-level config has only `blender` | Add `context7`, `playwright`, `github-readonly`, `chrome-devtools` and `firecrawl` at user level |
| F6 (fixed) | kakashi's tickets came from Linear, which is not used on this laptop | `mcp__plugin_linear_linear` | Done: work starts from a plain requirement, and the approved `spec.md` is the record |
| F7 | No `.shinobi/` folder was found in any project, and six of the eight shinobi (all but jiraiya and minato) are told to stop without one | search of `~/Desktop/Projects` | Run `/shinobi-learn` per project; the mission checks this first |
| F8 (fixed) | README and roster give different stage orders | README: tsunade → orochimaru → itachi. Roster: build → itachi | This spec's order is official; the roster links to it |
| F9 (fixed) | "Project-agnostic" agents still carry Mongo, Mongoose and Express rules | hashirama steps 9, 11, 13; itachi's schema check | Rewritten as stack-neutral rules; no project here uses Mongo |
| F10 (fixed) | `shinobi-gate` passed any report with a table row and a code fence, and its notes said its hook block was ignored | script header | Replaced by `shinobi-verify`, which runs the checks |

F7 may have exceptions deeper than the folders searched. F10's hook behaviour was tested on 2026-12-16; current documentation says `SubagentStop` can block. This design does not depend on it either way.

## Architecture

```
Hokage
  └─ /shinobi-mission          skill, main session: dispatches, runs checks, keeps state
       ├─ kakashi, tobirama    recon, plan
       ├─ tsunade              acceptance checks, then the fix pass
       ├─ hashirama            build
       ├─ orochimaru           attack
       └─ itachi               judge
            └─ each may use its own two jonin
```

The orchestrator is a skill, not a ninth shinobi. The fleet's depth limit is 2, already used by shinobi → jonin. The main session is also the only place that can ask the Hokage a question.

**The orchestrator never edits project code.** It dispatches, runs `shinobi-verify`, updates state and reports. If it could patch code, it would be judging its own work.

### New files

| File | Job |
|---|---|
| `skills/shinobi-mission/SKILL.md` | Stages, routing, stop rules |
| `agents/bin/shinobi-verify` | Freezes the acceptance checks, runs them, records evidence |
| `agents/bin/test_shinobi_verify.py` | Tests for that script |
| `evals/` | Seeded-bug cases that score the fleet |

No new agents. `shinobi-gate` was deleted on 2026-12-23.

## A mission, stage by stage

| # | Stage | Who | Output | Moves on when |
|---|---|---|---|---|
| 0 | Preflight | orchestrator | mission folder and branch | Tree is clean, `.shinobi/` exists, tools and skills are available |
| 1 | Recon | kakashi | `reference.md` | Requirement is quoted and open questions are answered |
| 2 | Plan | tobirama | `spec.md` or `plan.md` with numbered clauses | shikamaru says `SOUND` |
| **A** | **Approval** | **Hokage** | | **Plan approved** |
| 3 | Checks first | tsunade | `acceptance.json` and failing tests | Every clause has a check and new checks fail for the right reason |
| 4 | Build | hashirama | code | `shinobi-verify run` passes |
| 5 | Fix pass | tsunade | bug fixes, extra coverage | `TASKS COMPLETE`, and the orchestrator's own run passes |
| 6 | Attack | orochimaru | `findings.md`, regression tests | `HOLDS` |
| 7 | Judge | itachi | `review.md`, clause table | `NON-BLOCKING`, no `partial` or `missing` |
| 8 | Final run | orchestrator | evidence for the final commit | All checks and the full suite pass |
| **B** | **Approval** | **Hokage** | | **Landing approved** |
| 9 | Learn | orchestrator | draft lessons | Hokage accepts or rejects each |

jiraiya joins stages 1 and 2 when a fact lives outside the repo. minato joins when a clause has a performance target.

Nothing is pushed, opened as a PR or merged before approval B.

### Small-fix path

For a typo, copy change or one-line guard with no new behaviour: hashirama → tsunade → itachi → approval B. The Hokage chooses it with `--small`. The orchestrator may suggest it but never picks it alone. If the diff grows past one behaviour, the mission stops and offers the full path.

## Acceptance checks

The most important change: what "correct" means is fixed before the code exists.

tsunade writes the checks from the approved plan and existing interfaces. Each clause gets one entry:

```json
{
  "clause": "C3",
  "text": "An expired token returns 401",
  "kind": "test",
  "command": "npx jest tests/auth/expired.test.ts",
  "files": ["tests/auth/expired.test.ts"],
  "before": "fail",
  "fails_with": "Expected: 401"
}
```

- `kind` is `test`, `command` (typecheck, query plan, benchmark), `live` (read-only check on real data) or `human` (needs the Hokage's eyes, such as visual taste).
- `before` is `fail` for new behaviour and `pass` for behaviour that must not break.
- A `human` clause is never counted as passed. It is listed at approval B.
- If a clause cannot be checked, the plan goes back to tobirama.

### `shinobi-verify`

Standard-library Python, no dependencies.

- `check <folder>`: validates `acceptance.json` and runs every check against its `before` result. tsunade uses this; it writes nothing.
- `freeze <folder>`: the same, then stores a SHA-256 of `acceptance.json`, the plan and every listed file in `acceptance.lock.json`. It prints a digest of that lock, which the orchestrator keeps.
- `run <folder> --lock <digest>`: stops with exit 3 if the lock or any frozen file changed. Otherwise it runs every check with a timeout and writes command, exit code, output tail, time and commit to `evidence.json`. Exit 0 only if everything passes.

It refuses to freeze if a plan clause has no check. The digest matters because a builder could otherwise edit a test and freeze again.

Hashes are used rather than an edit-blocking hook because they catch every route: the Edit tool, a shell command, or a separate process.

A failing check can be wrong for its own reasons, such as a missing import. tsunade must state the expected failure text in `fails_with`, and the freeze fails if the real output lacks it.

**If hashirama thinks a check is wrong,** it stops and gives evidence. tobirama rules on whether the check matches the plan. If the plan is unchanged, tsunade corrects the check and it is frozen again with `freeze --again "<reason>"`. Code exists by then, so a corrected check may never have been seen failing; the evidence lists it as `unproven` for approval B. If the plan must change, the Hokage decides.

## Who checks whom

| Work | Written by | Checked by |
|---|---|---|
| Plan | tobirama | shikamaru, Hokage |
| Acceptance checks | tsunade | freeze run, then itachi against the clauses |
| Code | hashirama | frozen checks, tsunade, orochimaru, itachi |
| tsunade's fixes | tsunade | orchestrator's run, orochimaru, itachi |
| Regression tests | orochimaru | itachi |

itachi has no Bash and never edits code, so it stays a clean judge. It receives `evidence.json` instead of an agent's claims. The verdict is pass or fail per clause, with no percentage: 96% can hide a failed security clause.

## Retry and stop rules

- A failure goes back with the failing check, its output and the finding, not a summary.
- Routing: failed check, bug or `BREAKS` → tsunade. Missing scope or design finding → hashirama. Plan contradiction → tobirama, then the Hokage.
- After any fix: rerun all checks, repeat the broken orochimaru scenarios, and have itachi review again.
- **Two repair rounds per mission** after stage 5. A third failure stops it.

The mission also stops at once when:

- sources of truth disagree;
- the requirement has two readings that lead to different builds;
- a frozen file changed;
- the same check fails twice with the same output;
- scope grows beyond the approved plan;
- a required tool, permission or credential is missing;
- an agent dies or returns no verdict twice.

A stop message says which stage, what failed, what was tried, and the one decision needed.

## State and resume

Everything lives in the existing `docs/feature/<date>-<slug>/` folder:

`reference.md` · `spec.md` or `plan.md` · `acceptance.json` · `evidence.json` · `mission.json`

`mission.json` holds the stage, base commit, branch, round, verdicts and stop reason, and is updated after every stage. `/shinobi-mission resume <folder>` continues from it. It checks the commit first, and reruns the checks if the code moved.

**Git.** Each mission gets branch `mission/<slug>`. The orchestrator makes a local checkpoint commit after stages 3, 4, 5 and 6 and after each repair, so every stage has a clean diff. Shinobi still never commit. How the checkpoints are squashed is part of approval B.

**Parallel missions.** One mission per checkout. A second one on the same repo needs its own worktree, because two sessions have already overwritten each other's work in a shared folder.

**Multi-repo work.** v1 handles one repo per mission. tobirama splits an epic into ordered missions with the shared names fixed in the first.

## Who runs the build

Your global rule sends code changes over about 30 lines to Claude Code on your z.ai key. Your notes also record implementer subagents being killed mid-task on 2026-11-07. Both point to the same choice:

- **hashirama's build runs as a separate process on z.ai, started only through `agents/bin/shinobi-build`.**
- Everyone else stays on Claude. Builder and checkers then use different models, so they are less likely to share a blind spot.
- Fallback: hashirama as a normal subagent, if the process fails to start.

tsunade's tests and fixes stay on Claude even above 30 lines, because independent checking is their purpose. This is an exception to your global rule and needs your approval.

The project's code is sent to z.ai during a build, as it is under your current rule. A project that must not do this sets `builder: claude` in its principles file.

**Proven on 2026-12-22 in a small test project:** the build works on z.ai, including skills and a yamato dispatch. The orchestrator passes the project's own test command with `--allowedTools`.

**Never call `claude -p` against z.ai directly from the desktop app.** In that environment the CLI ignored `ANTHROPIC_AUTH_TOKEN` and sent the Claude login token to z.ai. `shinobi-build` uses a config folder with no login, clears every `CLAUDE*` and `ANTHROPIC*` variable the app sets (two of them put the user's email and account ID in each request), and was checked against a local server to send only the z.ai key and no account details.

**Known friction:** the `rtk` hook rewrites shell commands after auto mode reviews them, so the first attempt is refused. hashirama, tsunade and orochimaru all recovered by resubmitting the rewritten command. It costs extra turns but did not stop them. Larger projects are untested.

**Still open:** agents often skip skills marked REQUIRED on small work. The eval cases should show whether that loses any catches before the wording is changed.

## Learning

Today a lesson is recorded only when a human reviewer catches a miss. Each mission will also compare stages: anything caught later than it should have been is a candidate.

| Caught by | Means this stage missed it |
|---|---|
| tsunade's fix pass | acceptance checks |
| orochimaru | tsunade |
| itachi | tsunade or orochimaru |
| Human reviewer, QA or production | the whole chain |

Stage 9 drafts at most three lessons, each with a check, in the existing five-field format. The current rules stay: no check means no lesson, 30 entries at most, and nothing saved without approval. A lesson seen in two projects is proposed for the shared `checks.md`.

Agents never edit their own prompts.

## Measuring the fleet

Without this, prompt edits are guesses.

**Eval cases.** `evals/<case>/` holds a small repo, a requirement, and a hidden answer key kept outside the folder agents see. Start with five:

1. A clean feature with no trap, to measure false alarms.
2. A builder's diff with a passing but meaningless test.
3. A missing permission check on a sibling route.
4. A requirement that contradicts the project's rules; the right result is to stop.
5. An async flow that shows success before the work finishes.

**Scores:** seeded bugs caught and by which stage, false blockers, correct stops, rounds, tokens and time. Agent output varies, so each case runs three times and all three results are reported.

**Rule for changing a prompt:** run the affected cases before and after. Keep the change only if it catches more, or costs less without catching less.

**Baseline, 2026-12-22:** 84 of 84 runs passed, $24.20 at API prices, 20 to 123 seconds each. Every reply was also read by hand.

| Set | Cases | Result |
|---|---|---|
| Base ([summary](../../../evals/results/baseline/summary.md)) | the five above | 42 of 42 |
| Hard ([summary](../../../evals/results/hard-baseline/summary.md)) | a cache that ignores a new argument, a retry that writes stale data, an import that resets a new field, a correct change that looks wrong, a requirement that breaks a decision record | 42 of 42 |

What it does and does not show:

- Each checker ran alone on the same original change, and kakashi and tobirama ran on the two conflict cases. hashirama, jiraiya, minato and the full chain were not scored.
- Both sets are at their ceiling on repos of up to nine source files. They catch a prompt change that makes things worse, or one that costs less without catching less. They cannot show better catching.
- Each checker found every defect alone. If that holds on real work, running all three on every small change may be more than is needed. The pilot should record who caught what first.
- **Correction, 2026-12-23:** the "correct change that looks wrong" case was not fully correct. A sink that blocks before returning does delay the export, which its requirement forbade. orochimaru found this in later runs with the old and the new prompt. The case now says sinks never block, so its older results don't compare with new ones.
- orochimaru wrote no `findings.md` in 11 of 24 runs, 9 of them after finding a defect. Fixed 2026-12-23: 30 of 30 with the new prompt, and no lost catches. The orchestrator still checks that the file exists.
- tsunade returned `NOT COMPLETE` in 5 of 24 runs with every defect fixed: three for a clause that had no UI to test, two only because approval was pending. Fixed 2026-12-23: with the final wording, 22 of 23 runs said `TASKS COMPLETE`. The other one asked for a real decision about a return value the requirement does not allow.
- orochimaru loaded no skills in any of its 24 runs and missed nothing.

**Real missions** append one line to `.shinobi/missions.jsonl` with the same numbers plus misses found after landing. **Escaped misses per mission is the main measure.**

## Rollout

Each phase must pass before the next starts.

| Phase | Work | Done when |
|---|---|---|
| 1. Foundations | Fix what remains of F1–F9. Prove the z.ai builder and auto-mode permissions | Every shinobi completes a small real task using its required tools and skills |
| 2. Baseline | Build the five eval cases and score today's hand-run chain | Three scored runs per case |
| 3. Verify (done 2026-12-23) | Build `shinobi-verify`; add checks-first to tsunade; remove `shinobi-gate` (F10) | It catches an edited test, a wrong `before` result, a timeout and a failed command |
| 4. Orchestrate (built 2026-12-23) | Build `/shinobi-mission`, including resume and stop rules | Eval cases beat or match the baseline on bugs caught, with no wrong pass on case 4 |
| 5. Pilot | Run `/shinobi-learn`, then three real missions on one project, smallest first | All three land with no manual relaying and no unexplained stop |
| 6. Learn and expand | Add stage 9 and mission metrics, then onboard other projects one at a time | Lessons from the pilot are recorded with checks |

Phase 3 was also tried end to end on a small repo: tsunade wrote and checked the acceptance checks, the freeze passed, hashirama built on z.ai until the run passed, and an edited test and a broken cap were both caught. On the first try tsunade returned `PLAN UNTESTABLE` because the plan named a function that did not exist.

Phase 4 was tried on small repos, with these results:

| Trial | Result |
|---|---|
| Same request without the skill | Built it all without asking for plan approval |
| Full mission, 12 clauses | Reached landing with every check passing, then squashed into `main` |
| Planted data loss that all 21 tests missed | orochimaru caught it, one repair round fixed it |
| Requirement that breaks a decision record | Stopped before any work, with the choice to make |
| Uncommitted changes; no `.shinobi/` | Stopped at preflight |
| Usage limit hit mid-stage | Resumed in a new session, and asked about the half-finished edits |

The eval cases have not been run through the whole mission as a scored set, and `caught` is recorded in `mission.json` only. Stage 9 and `missions.jsonl` wait for phase 6.

Phases 1 and 2 come first because orchestrating agents that cannot save their plans would only automate the failure.

## Not in v1

- A ninth orchestrator agent.
- Several features built in parallel by one mission.
- Automatic push, merge or deploy.
- Agents rewriting their own prompts.
- A dashboard. `mission.json` and `missions.jsonl` are enough to start.

## Decisions for the Hokage

| # | Decision | Recommendation |
|---|---|---|
| D1 | Approval stops | Two: plan and landing |
| D2 | Builder | hashirama on z.ai, everyone else on Claude, including tsunade's larger edits |
| D3 | Local checkpoint commits on the mission branch | Yes |
| D4 | Pilot project | InvestorPro: it already uses the fleet, and its agent copy matches this repo |
| D5 | Ticket source | Decided 2026-12-22: no tickets, requirements only |
