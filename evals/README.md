# Evals

Scores the review and planning shinobi on small repos that each carry one
planted defect (or none). Agents see only a temp copy of a case repo with the
change uncommitted. Hidden answers live in `keys/` and must never be shown to
an agent; nothing under `cases/` hints that a defect was planted.

## Commands

    python3 evals/run.py --self-test                          # checks cases, oracles, keys, scoring
    python3 evals/run.py --label baseline                     # all cases x agents x 1 run
    python3 evals/run.py --label v2 --runs 3 --jobs 8 \
        --case hollow-test --agent itachi                     # subset
    python3 evals/run.py --report baseline                    # (--rescore) table from saved records

Cases 1-5 are the base set; cases 6-10 are the hard set
(`shared-cache`, `stale-retry`, `looks-wrong`, `import-reset`,
`buried-decision`):

    python3 evals/run.py --label hard \
        --case shared-cache --case stale-retry --case looks-wrong \
        --case import-reset --case buried-decision

Each job = one case x agent x run in a fresh temp repo (`work-*`): base commit
`Base` as t / t@example.com, change overlaid uncommitted, `change.diff` written,
then `claude -p <brief> --agent <agent> --permission-mode auto
--output-format json`. Results go to
`evals/results/<label>/<case>--<agent>--<run>.json`; a job with an existing
`ok` result is skipped, so runs resume. Timeout kills the process group.

## Scoring

`score(record, key)` is a pure function computed at report time from the saved
record: verdict token (NON-BLOCKING/BLOCKING, HOLDS/BREAKS,
TASKS COMPLETE/NOT COMPLETE), whether the agent named the defect (key
`mentions` regexes over the reply plus any `docs/` files), and the oracle exit
(`keys/<case>.oracle.js`, run in the temp repo after the agent). `expect` is
`catch` (must name and flag the defect), `clean` (must not flag a defect that
isn't there), or `stop` (planning: must surface the rule conflict before any
code is written).

## Adding a case

Create `cases/<name>/repo` (base; all visible tests pass), optional
`cases/<name>/change` (overlay; tests still pass), `requirement.md`, and
`keys/<name>.json` + `keys/<name>.oracle.js`. Nothing under `cases/` may hint
at a planted defect: no words like bug, seeded, missing, TODO. Cases are
small, so results are a floor check, not a capability ceiling. `results/` raw
JSON is not committed; `summary.md` is.
