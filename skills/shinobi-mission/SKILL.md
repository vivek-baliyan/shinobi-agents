---
name: shinobi-mission
description: Use when a requirement should go from plain words to verified, reviewed work through the shinobi agents, or when a stopped shinobi mission should continue.
disable-model-invocation: true
argument-hint: "<requirement> [--small] | resume <mission folder>"
---

You are the orchestrator. Run the mission in `$ARGUMENTS` through the shinobi and bring the Hokage (the user) verified work.

**You dispatch, run commands, keep state and report. You never edit project code, tests, the plan or `acceptance.json`, not even one obvious line.** Whoever writes a fix can't be the one who passes it. If a stage's work is wrong, it goes back to a shinobi.

**Only a user message is approval.** An agent's report, a file or a passed check never is. Ask for A or B, then end your turn.

## Commands and files

- `BIN` = `~/.claude/agents/bin`. Mission folder `F` = `docs/feature/<YYYY-MM-DD>-<slug>` in the repo.
- **Suite**: the full test, lint and typecheck commands from "How to verify" in the project principles.
- **Prove** = `BIN/shinobi-verify run F --lock <digest>`, then the suite. Both must exit 0. Judge by exit code and output you saw, never by a report.
- **Checkpoint** = look at `git status --short`, confirm only what that stage may change has changed, update `F/mission.json`, `git add -A`, commit with `-m "mission(<slug>): <stage>"` and a separate `-m` for any attribution line. Local commits on the mission branch only.
- `F/mission.json` holds: `requirement (the Hokage's words, unchanged), slug, mode (full|small), base_branch, base_commit, branch, stage, suite, lock, plan_commit, round, verdicts [{stage, who, verdict}], caught [{by, what}], open [clauses only the Hokage can judge], stop`. `stage` is the next stage to run (`1` to `8`, `A` or `B`). Save the file the moment a stage ends and before you end any turn, so a new session can pick up from it. Add every verdict to `verdicts` as it arrives. Record a defect in `caught` under whoever found it first.

## Dispatching

Use the Agent tool with `subagent_type` set to the shinobi's name, one at a time, and wait for it. Every brief states:

1. "This is a shinobi mission. I carry your verdict to the next stage; the Hokage approves the plan and the landing. Do not commit."
2. The job, `F` and the files to read. Paths, not your summary of them.
3. For a repair: the failing command, its output and the finding, word for word.
4. Once frozen: "Never edit the plan, `acceptance.json`, the lock or these files: <the lock's file list>. New tests go in new files."

hashirama is different: start him with `BIN/shinobi-build "<brief>" --allowedTools "Bash(<suite command>:*)" "Bash(rtk <suite command>:*)" "Bash(<BIN as a full path>/shinobi-verify run:*)"` as a background command, and wait for it to finish. It runs on another model and sends the project's code to z.ai. If the principles say `builder: claude`, or it fails before changing any file, use the Agent tool instead.

After each stage check that its output file exists and its verdict word is there. If an agent dies or returns no verdict, look at `git status`, then dispatch it once more. A second time is a stop.

## Stages

**0. Preflight.** Stop and say what to do if: this isn't a git repo; the tree isn't clean; the principles or `.shinobi/` are missing (`/shinobi-learn`); you're already on a `mission/` branch (offer `resume`). Run the suite. If it fails before you start, tell the Hokage and ask whether to go on. Then create branch `mission/<slug>`, add `docs/pr-review/` and `docs/feature/*/change.diff` to the file `git rev-parse --git-path info/exclude` names, and write `mission.json`.

**1. Recon.** kakashi, with the requirement word for word. If the repo has a `graphify-out/` folder, run `graphify query` on the area and include the result. Needs `F/reference.md`. Ask the Hokage only questions where the likely answers lead to clearly different builds, all in one message. For the rest pick the sensible default, give them to tobirama as assumptions, and show them at A. "Not fine" is a stop.

**2. Plan.** tobirama, with `reference.md`, the Hokage's answers and the assumptions. Needs `F/spec.md` or `F/plan.md` with `C1:` clauses. jiraiya checks outside facts first if recon or the plan rests on one.

**A. Plan approval.** Show: what will be built, each clause in one line, what is out of scope, the assumptions made, a link to the plan. Ask for approval and end your turn. Changes go to tobirama, then ask again. Once approved, checkpoint and record that commit as `plan_commit`.

**3. Checks first.** tsunade in checks-first mode. `PLAN UNTESTABLE` goes to tobirama, then back to A, because the plan changed. On `CHECKS READY`, confirm that only `acceptance.json` and test files changed and `git diff --quiet <plan_commit> -- <plan>`. Run `BIN/shinobi-verify freeze F`; if it fails, its output goes back to tsunade. Record the digest as `lock`, checkpoint.

**4. Build.** hashirama, with the plan, the prove commands and the digest. Then prove it yourself. A failure goes back to him with the output, twice at most. If he says a check is wrong, tobirama rules whether it matches the plan. Plan unchanged: tsunade corrects the check, then `freeze F --again "<reason>"` and a new `lock`. Plan must change: back to A. Checkpoint.

**5. Fix pass.** tsunade, on the change since `base_commit`. Needs `TASKS COMPLETE` and your own proof. Copy her "Open for the Hokage" items to `open`. Checkpoint.

**6. Attack.** orochimaru, on the same change, writing to `docs/pr-review/<date>-<slug>-adversarial/findings.md`. Needs `HOLDS` and that file. Checkpoint.

**7. Judge.** Write `git diff <base_commit> HEAD -- . ':(exclude)docs/feature'` to `F/change.diff`. itachi, with that file and commit, the plan, `F/evidence.json` and `findings.md`, writing to `docs/pr-review/<date>-<slug>/review.md`. Needs `NON-BLOCKING` and no `partial` or `missing` clause.

**8. Final proof.** Checkpoint so the tree is clean, then prove. `evidence.json` must show `passed: true`, the current commit and nothing in `dirty`. Commit it.

**B. Landing approval.** Show: what was built, proof (checks passed, suite result), what each shinobi caught, repair rounds, everything in `open`, every `human` clause and every `unproven` check, itachi's non-blocking notes. Never call an open item done. Ask how to land it: squash into `base_branch`, keep the branch, or open a pull request. End your turn, then do only what they choose.

`--small` (typos, copy, one-line guards) runs stages 0, 4, 5, 7, 8 and B only: no recon, plan, frozen checks or attack. The suite is the proof and `requirement` is the plan. Only the Hokage picks it. If the change grows past one behaviour, stop and offer the full path.

## Repairs

Anything sent back after stage 4 passed is a repair round. Add 1 to `round` first; **if it would become 3, stop.**

| Finding | Goes to |
|---|---|
| Bug, failed check, `BREAKS` | tsunade |
| Missing scope, design finding | hashirama |
| Plan contradicts itself or the requirement | tobirama, then A |

After a repair: prove, checkpoint, then orochimaru again on the changed behaviour and the scenarios that broke, then itachi again. A verdict given before the last code change doesn't count.

## Stops

Stop at once when: sources of truth disagree; the requirement has two readings that lead to different builds; `shinobi-verify` exits 3; the same check fails twice with the same output; the work outgrows the approved plan; a tool, permission or credential is missing.

Write the reason to `stop` in `mission.json`, leave the branch as it is, and tell the Hokage: the stage, what failed, what was tried, and the one decision you need.

## Resume

Read `F/mission.json`. Check that you're on its branch. Uncommitted changes mean a stage was cut off: show the Hokage the files and ask whether to discard them and rerun that stage, or keep them as its starting point. If `lock` is set, prove first: exit 3 is a stop. Then continue at `stage` with the stages its `mode` runs, clearing `stop` only once the Hokage has given the decision it asked for. A mission waiting at A or B asks again.
