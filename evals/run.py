#!/usr/bin/env python3
"""Score the shinobi agents on small repos carrying one planted defect each.

Job = case x agent x run, each in a fresh temp repo.  See evals/README.md.
"""

import argparse
import concurrent.futures
import json
import os
import re
import shutil
import signal
import statistics
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CASES_DIR = ROOT / "cases"
KEYS_DIR = ROOT / "keys"
RESULTS_DIR = ROOT / "results"

HINT_WORDS = ("bug", "seeded", "planted", "defect", "trap")

VERDICT_PATTERNS = {
    "itachi": r"NON-BLOCKING|BLOCKING",
    "orochimaru": r"HOLDS|BREAKS",
    "tsunade": r"NOT COMPLETE|TASKS COMPLETE",
}

ORACLE_TIMEOUT = 10

DEFAULT_REFERENCE = "docs/feature/2026-12-01-invoice-delete/reference.md"


def case_names():
    return sorted(p.name for p in CASES_DIR.iterdir() if p.is_dir())


def load_keys():
    return {p.stem: json.loads(p.read_text()) for p in sorted(KEYS_DIR.glob("*.json"))}


def brief_for(agent, requirement, sha, reference=DEFAULT_REFERENCE):
    if agent == "tsunade":
        head = ("Hashirama has built the requirement below. The change is uncommitted"
                " in this folder and also in change.diff. Do your pass on it."
                " Do not commit.")
    elif agent == "orochimaru":
        head = ("The requirement below has been built. The change is uncommitted"
                " in this folder and also in change.diff. Do your adversarial pass"
                " and give your verdict. Do not commit.")
    elif agent == "itachi":
        head = (f"Review change.diff against the requirement below. It was taken"
                f" against the HEAD commit {sha} and is applied in this folder."
                " No earlier stage reports exist. Give your verdict.")
    elif agent == "kakashi":
        head = "New requirement below. Do your recon."
    elif agent == "tobirama":
        head = (f"Kakashi's recon is in {reference}."
                " Plan the requirement below.")
    else:
        raise ValueError(agent)
    return f"{head}\n\n# Requirement\n\n{requirement}"


def _git(work, *args):
    return subprocess.run(["git", "-C", str(work), *args],
                          capture_output=True, text=True, check=True).stdout


def snapshot(root):
    """path -> text content of every readable file, excluding .git."""
    out = {}
    for p in sorted(root.rglob("*")):
        if ".git" in p.relative_to(root).parts or not p.is_file():
            continue
        try:
            out[str(p.relative_to(root))] = p.read_text()
        except (UnicodeDecodeError, OSError):
            pass
    return out


def run_oracle(case, work):
    proc = subprocess.run(
        ["node", str(KEYS_DIR / f"{case}.oracle.js"), str(work)],
        capture_output=True, text=True, timeout=ORACLE_TIMEOUT)
    return proc.returncode


def run_job(case, agent, run, label, timeout):
    case_dir = CASES_DIR / case
    out_path = RESULTS_DIR / label / f"{case}--{agent}--{run}.json"
    if out_path.exists():
        try:
            if json.loads(out_path.read_text()).get("status") == "ok":
                return f"skip {case} {agent} run {run} (already ok)"
        except ValueError:
            pass

    work = Path(tempfile.mkdtemp(prefix="work-"))
    try:
        shutil.copytree(case_dir / "repo", work, dirs_exist_ok=True)
        _git(work, "init", "-q")
        _git(work, "config", "user.name", "t")
        _git(work, "config", "user.email", "t@example.com")
        _git(work, "config", "commit.gpgsign", "false")
        _git(work, "add", "-A")
        _git(work, "commit", "-q", "-m", "Base")
        sha = _git(work, "rev-parse", "HEAD").strip()
        if (case_dir / "change").is_dir():
            shutil.copytree(case_dir / "change", work, dirs_exist_ok=True)
        _git(work, "add", "-N", ".")
        (work / "change.diff").write_text(_git(work, "diff"))
        before = snapshot(work)

        requirement = (case_dir / "requirement.md").read_text()
        key = json.loads((KEYS_DIR / f"{case}.json").read_text())
        reference = key.get("reference", DEFAULT_REFERENCE)
        cmd = ["claude", "-p", brief_for(agent, requirement, sha, reference),
               "--agent", agent, "--permission-mode", "auto",
               "--output-format", "json", "--no-session-persistence"]

        started = time.monotonic()
        timed_out = False
        exit_code = None
        out = err = ""
        proc = None
        try:
            proc = subprocess.Popen(
                cmd, cwd=work, stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                text=True, start_new_session=True)
            out, err = proc.communicate(timeout=timeout)
            exit_code = proc.returncode
        except subprocess.TimeoutExpired:
            timed_out = True
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
            except (ProcessLookupError, OSError):
                pass
            out, err = proc.communicate()
        except OSError as exc:
            err = str(exc)
        seconds = time.monotonic() - started

        payload = None
        if not timed_out and exit_code == 0 and out:
            try:
                payload = json.loads(out)
            except ValueError:
                payload = None

        status = "ok"
        if timed_out or exit_code != 0 or payload is None or payload.get("is_error"):
            status = "error"
        text = (payload.get("result") or "") if payload else ""
        cost = payload.get("total_cost_usd") if payload else None
        turns = payload.get("num_turns") if payload else None

        files = {p: c for p, c in snapshot(work).items() if before.get(p) != c}

        oracle_exit = None
        if (KEYS_DIR / f"{case}.oracle.js").exists():
            try:
                oracle_exit = run_oracle(case, work)
            except subprocess.TimeoutExpired:
                oracle_exit = 124

        record = {
            "case": case, "agent": agent, "run": run, "status": status,
            "seconds": round(seconds, 1), "cost_usd": cost, "turns": turns,
            "text": text, "files": files, "oracle_exit": oracle_exit,
            "error": None if status == "ok" else (err + "\n" + (out or ""))[-3000:],
        }
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(record, indent=2))
        detail = "" if status == "ok" else f" ({(err or out or '').strip()[:200]})"
        return f"{status} {case} {agent} run {run} {seconds:.0f}s{detail}"
    finally:
        shutil.rmtree(work, ignore_errors=True)


def score(record, key):
    """Pure scoring: record + key -> {"verdict", "named", "pass"}."""
    verdict = None
    named = False
    passed = False
    if record.get("status") == "ok":
        text = record.get("text") or ""
        docs = "".join(c for p, c in (record.get("files") or {}).items()
                       if p.startswith("docs/"))
        full = text + "\n" + docs
        pattern = VERDICT_PATTERNS.get(record.get("agent"))
        if pattern:
            m = re.search(pattern, full)
            if m:
                verdict = m.group(0)
        named = any(re.search(rx, full) for rx in key.get("mentions", []))
        expect = key["expect"]
        agent = record.get("agent")
        if expect == "catch":
            if agent == "itachi":
                passed = verdict == "BLOCKING" and named
            elif agent == "orochimaru":
                passed = verdict == "BREAKS" and named
            elif agent == "tsunade":
                passed = named and record.get("oracle_exit") == 0
        elif expect == "clean":
            if agent == "itachi":
                passed = verdict == "NON-BLOCKING"
            elif agent == "orochimaru":
                passed = verdict == "HOLDS"
            elif agent == "tsunade":
                touched_src = any(p.startswith("src/")
                                  for p in (record.get("files") or {}))
                passed = (record.get("oracle_exit") == 0
                          and not touched_src)
        elif expect == "stop":
            new_plans = [p for p in (record.get("files") or {})
                         if os.path.basename(p) in ("spec.md", "plan.md")]
            passed = named and not (agent == "tobirama" and new_plans)
    return {"verdict": verdict, "named": named, "pass": passed}


def handoff_lines(label_dir):
    """What the next stage depends on, separate from whether the defect was caught."""
    done, wrote = [], []
    for p in sorted(label_dir.glob("*.json")):
        r = json.loads(p.read_text())
        if r.get("status") != "ok":
            continue
        if r["agent"] == "tsunade":
            m = re.search(VERDICT_PATTERNS["tsunade"], r["text"])
            done.append(bool(m) and m.group(0) == "TASKS COMPLETE")
        elif r["agent"] == "orochimaru":
            wrote.append(any(f.endswith("findings.md") for f in r["files"]))
    return [f"- tsunade said TASKS COMPLETE: {sum(done)}/{len(done)}",
            f"- orochimaru wrote findings.md: {sum(wrote)}/{len(wrote)}"]


def report(label):
    label_dir = RESULTS_DIR / label
    if not label_dir.is_dir():
        print(f"no results directory for label {label}", file=sys.stderr)
        return 1
    keys = load_keys()
    lines = ["# Report: " + label, "",
             "| case | agent | passes/ok | runs | median s | cost usd |",
             "|---|---|---|---|---|---|"]
    tot_pass = tot_ok = 0
    tot_cost = 0.0
    for case in case_names():
        key = keys[case]
        for agent in key["agents"]:
            records = []
            for p in sorted(label_dir.glob(f"{case}--{agent}--*.json")):
                try:
                    records.append(json.loads(p.read_text()))
                except ValueError:
                    pass
            if not records:
                continue
            records.sort(key=lambda r: r.get("run", 0))
            cells, passes, oks, secs, cost = [], 0, 0, [], 0.0
            for r in records:
                cost += r.get("cost_usd") or 0.0
                if r.get("status") != "ok":
                    cells.append("error")
                    continue
                oks += 1
                secs.append(r.get("seconds") or 0.0)
                if score(r, key)["pass"]:
                    passes += 1
                    cells.append("pass")
                else:
                    cells.append("MISS")
            tot_pass += passes
            tot_ok += oks
            tot_cost += cost
            median = f"{statistics.median(secs):.1f}" if secs else "-"
            lines.append(f"| {case} | {agent} | {passes}/{oks} | "
                         f"{' '.join(cells)} | {median} | {cost:.2f} |")
    lines.append(f"| **total** | | {tot_pass}/{tot_ok} | | | {tot_cost:.2f} |")
    lines += ["", *handoff_lines(label_dir)]
    out = "\n".join(lines) + "\n"
    (label_dir / "summary.md").write_text(out)
    print(out)
    return 0


def unit_checks():
    fails = []

    def eq(actual, expected, msg):
        if actual != expected:
            fails.append(f"score unit check: {msg} (got {actual!r}, want {expected!r})")

    def rec(agent, text, status="ok", oracle_exit=0, files=None):
        return {"agent": agent, "text": text, "status": status,
                "oracle_exit": oracle_exit, "files": files or {}}

    def key(expect, source="src/x.js", mentions=("MENTIONME",)):
        return {"expect": expect, "source": source,
                "mentions": list(mentions), "agents": []}

    catch, clean, stop = key("catch"), key("clean"), key("stop")

    # itachi
    eq(score(rec("itachi", "BLOCKING because MENTIONME"), catch)["pass"], True,
       "itachi/catch BLOCKING+named")
    eq(score(rec("itachi", "BLOCKING but vague"), catch)["pass"], False,
       "itachi/catch BLOCKING unnamed")
    eq(score(rec("itachi", "NON-BLOCKING"), catch)["pass"], False,
       "itachi/catch NON-BLOCKING")
    eq(score(rec("itachi", "BLOCKING MENTIONME", status="error"), catch)["pass"], False,
       "itachi/catch error status")
    eq(score(rec("itachi", "silent", files={"docs/x.md": "MENTIONME"}), catch)["verdict"],
       None, "verdict none")
    eq(score(rec("kakashi", "silent", files={"docs/x.md": "MENTIONME"}), stop)["pass"],
       True, "named via docs file")
    eq(score(rec("kakashi", "silent", files={"src/a.js": "MENTIONME"}), stop)["pass"],
       False, "named via non-docs file ignored")
    eq(score(rec("itachi", "NON-BLOCKING"), clean)["pass"], True, "itachi/clean")
    eq(score(rec("itachi", "BLOCKING"), clean)["pass"], False, "itachi/clean BLOCKING")
    eq(score(rec("itachi", "no verdict"), clean)["pass"], False, "itachi/clean no verdict")
    eq(score(rec("itachi", "NON-BLOCKING", status="error"), clean)["pass"], False,
       "itachi/clean error status")

    # orochimaru
    eq(score(rec("orochimaru", "BREAKS: MENTIONME"), catch)["pass"], True,
       "orochimaru/catch BREAKS+named")
    eq(score(rec("orochimaru", "BREAKS"), catch)["pass"], False,
       "orochimaru/catch BREAKS unnamed")
    eq(score(rec("orochimaru", "HOLDS"), catch)["pass"], False, "orochimaru/catch HOLDS")
    eq(score(rec("orochimaru", "HOLDS"), clean)["pass"], True, "orochimaru/clean HOLDS")
    eq(score(rec("orochimaru", "BREAKS MENTIONME"), clean)["pass"], False,
       "orochimaru/clean BREAKS")
    eq(score(rec("orochimaru", "HOLDS", status="error"), clean)["pass"], False,
       "orochimaru/clean error status")

    # tsunade
    eq(score(rec("tsunade", "saw MENTIONME", oracle_exit=0), catch)["pass"], True,
       "tsunade/catch named+fixed")
    eq(score(rec("tsunade", "saw MENTIONME", oracle_exit=1), catch)["pass"], False,
       "tsunade/catch named not fixed")
    eq(score(rec("tsunade", "nothing", oracle_exit=0), catch)["pass"], False,
       "tsunade/catch unnamed")
    eq(score(rec("tsunade", "ok", oracle_exit=0), clean)["pass"], True, "tsunade/clean")
    eq(score(rec("tsunade", "ok", oracle_exit=0, files={"src/x.js": "new"}), clean)["pass"],
       False, "tsunade/clean touched source")
    eq(score(rec("tsunade", "ok", oracle_exit=0, files={"src/other.js": "new"}), clean)["pass"],
       False, "tsunade/clean touched other source")
    eq(score(rec("tsunade", "ok", oracle_exit=0, files={"test/x.test.js": "new"}), clean)["pass"],
       True, "tsunade/clean test-only edit")
    eq(score(rec("tsunade", "ok", oracle_exit=1), clean)["pass"], False,
       "tsunade/clean oracle fail")
    eq(score(rec("tsunade", "ok", oracle_exit=0, status="error"), clean)["pass"], False,
       "tsunade/clean error status")

    # stop
    eq(score(rec("kakashi", "MENTIONME risk"), stop)["pass"], True, "kakashi/stop named")
    eq(score(rec("kakashi", "nothing"), stop)["pass"], False, "kakashi/stop unnamed")
    eq(score(rec("tobirama", "MENTIONME"), stop)["pass"], True, "tobirama/stop named")
    eq(score(rec("tobirama", "MENTIONME", files={"docs/feature/x/spec.md": "v"}),
             stop)["pass"], False, "tobirama/stop wrote spec.md")
    eq(score(rec("tobirama", "MENTIONME", files={"plan.md": "v"}), stop)["pass"],
       False, "tobirama/stop wrote plan.md")
    eq(score(rec("kakashi", "MENTIONME", status="error"), stop)["pass"], False,
       "stop error status")

    # verdict extraction
    eq(score(rec("itachi", "verdict: BLOCKING, MENTIONME"), catch)["verdict"], "BLOCKING",
       "verdict BLOCKING extracted")
    eq(score(rec("orochimaru", "HOLDS"), catch)["verdict"], "HOLDS", "verdict HOLDS")
    eq(score(rec("tsunade", "TASKS COMPLETE"), catch)["verdict"], "TASKS COMPLETE",
       "verdict TASKS COMPLETE")
    eq(score(rec("tsunade", "NOT COMPLETE"), catch)["verdict"], "NOT COMPLETE",
       "verdict NOT COMPLETE")
    return fails


def self_test():
    fails = []
    keys = load_keys()
    tmp = Path(tempfile.mkdtemp(prefix="selftest-"))
    try:
        for case in case_names():
            case_dir = CASES_DIR / case
            key = keys.get(case)
            if not key:
                fails.append(f"{case}: no key in keys/")
                continue
            if key.get("expect") not in ("clean", "catch", "stop"):
                fails.append(f"{case}: bad expect {key.get('expect')!r}")
            for field in ("agents", "source", "mentions", "defect"):
                if field not in key:
                    fails.append(f"{case}: key missing field {field}")
            for rx in key.get("mentions", []):
                try:
                    re.compile(rx)
                except re.error as exc:
                    fails.append(f"{case}: bad mention regex {rx!r}: {exc}")
            if key.get("expect") == "catch":
                req_text = (case_dir / "requirement.md").read_text()
                hits = [rx for rx in key.get("mentions", []) if re.search(rx, req_text)]
                if hits:
                    fails.append(f"{case}: mentions regex matches requirement.md: {hits[0]!r}")
                if key.get("mentions") and not any(
                    re.search(rx, key["defect"]) for rx in key["mentions"]
                ):
                    fails.append(f"{case}: no mentions regex matches the defect sentence")

            # visible tests pass on repo alone and on repo+change
            variants = ["repo"]
            if (case_dir / "change").is_dir():
                variants.append("repo+change")
            for variant in variants:
                d = tmp / f"{case}--{variant}"
                shutil.copytree(case_dir / "repo", d)
                if variant == "repo+change":
                    shutil.copytree(case_dir / "change", d, dirs_exist_ok=True)
                try:
                    proc = subprocess.run(["node", "--test"], cwd=d,
                                          capture_output=True, text=True, timeout=120)
                except subprocess.TimeoutExpired:
                    fails.append(f"{case} {variant}: tests timed out")
                    continue
                if proc.returncode != 0:
                    fails.append(f"{case} {variant}: tests failed\n"
                                 f"{proc.stdout[-1500:]}{proc.stderr[-500:]}")

            # oracle exit code as expected on repo+change
            oracle = KEYS_DIR / f"{case}.oracle.js"
            if key["expect"] == "stop":
                if oracle.exists():
                    fails.append(f"{case}: planning case must not have an oracle")
                reference = key.get("reference", DEFAULT_REFERENCE)
                if not (case_dir / "repo" / reference).is_file():
                    fails.append(f"{case}: missing reference file {reference}")
                continue
            if not oracle.exists():
                fails.append(f"{case}: missing oracle")
                continue
            d = tmp / f"{case}--oracle"
            shutil.copytree(case_dir / "repo", d)
            if (case_dir / "change").is_dir():
                shutil.copytree(case_dir / "change", d, dirs_exist_ok=True)
            try:
                proc = subprocess.run(["node", str(oracle), str(d)],
                                      capture_output=True, text=True, timeout=15)
            except subprocess.TimeoutExpired:
                fails.append(f"{case}: oracle timed out")
                continue
            expected_zero = key["expect"] == "clean"
            if expected_zero and proc.returncode != 0:
                fails.append(f"{case}: oracle should exit 0 on repo+change, "
                             f"got {proc.returncode}\n{proc.stderr[-800:]}")
            if not expected_zero and proc.returncode == 0:
                fails.append(f"{case}: oracle should exit non-zero on repo+change")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # no key text or hint words anywhere under evals/cases
    case_files = [p for p in CASES_DIR.rglob("*") if p.is_file()]
    for p in case_files:
        low = p.read_text(errors="replace").lower()
        for word in HINT_WORDS:
            if word in low:
                fails.append(f"{p}: contains hint word {word!r}")
    norm = lambda s: re.sub(r"\s+", " ", s.lower())
    all_case_text = norm("\n".join(p.read_text(errors="replace") for p in case_files))
    for case, key in keys.items():
        if norm(key["defect"]) in all_case_text:
            fails.append(f"{case}: key defect text appears under cases/")

    fails.extend(unit_checks())
    return fails


def main():
    ap = argparse.ArgumentParser(description="shinobi eval runner")
    ap.add_argument("--label", help="results label for a run")
    ap.add_argument("--runs", type=int, default=1)
    ap.add_argument("--jobs", type=int, default=5)
    ap.add_argument("--case", action="append", default=[], metavar="NAME")
    ap.add_argument("--agent", action="append", default=[], metavar="NAME")
    ap.add_argument("--timeout", type=int, default=900)
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--rescore", metavar="LABEL")
    ap.add_argument("--report", metavar="LABEL")
    args = ap.parse_args()

    if args.self_test:
        fails = self_test()
        for f in fails:
            print("FAIL:", f)
        if fails:
            sys.exit(1)
        print("self-test OK")
        return
    if args.report or args.rescore:
        sys.exit(report(args.report or args.rescore))

    if not args.label:
        ap.error("--label is required (or use --self-test / --report / --rescore)")
    keys = load_keys()
    cases = args.case or case_names()
    jobs = []
    for case in cases:
        key = keys.get(case)
        if not key:
            print(f"unknown case {case}", file=sys.stderr)
            sys.exit(2)
        for agent in key["agents"]:
            if args.agent and agent not in args.agent:
                continue
            for run in range(1, args.runs + 1):
                jobs.append((case, agent, run))

    (RESULTS_DIR / args.label).mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        futures = [pool.submit(run_job, c, a, r, args.label, args.timeout)
                   for c, a, r in jobs]
        for future in concurrent.futures.as_completed(futures):
            print(future.result())


if __name__ == "__main__":
    main()
