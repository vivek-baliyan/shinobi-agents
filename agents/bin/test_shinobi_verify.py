#!/usr/bin/env python3
"""Tests for shinobi-verify: run the real script by subprocess in temp git repos."""
import hashlib, json, os, shutil, subprocess, tempfile, time, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "shinobi-verify")
M = "docs/feature/2026-01-01-x"          # mission folder inside each temp repo

FAILING = "print('NOT READY'); raise SystemExit(1)\n"
# frozen test: passes only once src/answer.txt says 42, so the "build" step
# writes implementation, never the test itself (a test edit would trip tamper detection)
RUNNER = '''import sys
try:
    v = open("src/answer.txt").read().strip()
except FileNotFoundError:
    v = ""
if v == "42":
    print("ok")
else:
    print("NOT READY")
    raise SystemExit(1)
'''
FAIL_CHECK = {"clause": "C1", "text": "it works", "kind": "test",
              "command": "python3 test/x.py", "files": ["test/x.py"],
              "before": "fail", "fails_with": "NOT READY", "timeout": 60}
PASSING = "print('ok')\n"
PASS_CHECK = {"clause": "C1", "text": "it works", "kind": "test",
              "command": "python3 test/x.py", "files": ["test/x.py"],
              "before": "pass", "timeout": 60}


class SVBase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="svt-")
        self.root = os.path.join(self.tmp, "repo")
        os.makedirs(os.path.join(self.root, M))
        for args in (("init",), ("config", "user.name", "t"), ("config", "user.email", "t@t"),
                     ("config", "commit.gpgsign", "false")):
            subprocess.run(["git", *args], cwd=self.root, check=True, capture_output=True)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    # helpers ---------------------------------------------------------------
    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.root, check=True, capture_output=True)

    def w(self, rel, content):
        p = os.path.join(self.root, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w") as f: f.write(content)

    def sv(self, *args):
        return subprocess.run(["python3", SCRIPT, *args], capture_output=True,
                              text=True, timeout=120, cwd=self.root)

    def accept(self, *checks):
        self.w(f"{M}/acceptance.json", json.dumps({"checks": list(checks)}))

    def spec(self, *clauses):
        self.w(f"{M}/spec.md", "\n".join(f"- {c}: thing" for c in clauses) + "\n")

    def lockfile(self):
        return json.load(open(os.path.join(self.root, M, "acceptance.lock.json")))

    def evid(self):
        return json.load(open(os.path.join(self.root, M, "evidence.json")))

    def freeze_ok(self, check=None):
        """Set up a failing acceptance check, freeze it, return the digest."""
        self.spec("C1")
        self.w("test/x.py", RUNNER)
        self.accept(check or FAIL_CHECK)
        r = self.sv("freeze", M)
        assert r.returncode == 0, r.stderr
        return r.stdout.strip().split()[-1]

    def answer(self, v):
        self.w("src/answer.txt", v + "\n")

    def tamper_lock_hashes(self):
        """Re-point the lock's file hashes at current contents, keeping its bytes."""
        p = os.path.join(self.root, M, "acceptance.lock.json")
        lock = json.load(open(p))
        for rel in lock["files"]:
            lock["files"][rel] = hashlib.sha256(open(os.path.join(self.root, rel), "rb").read()).hexdigest()
        with open(p, "w") as f: json.dump(lock, f, indent=2, sort_keys=True)

    def no_sleep(self, needle="sleep 30"):
        for _ in range(30):
            if subprocess.run(["pgrep", "-f", needle], capture_output=True).returncode != 0:
                return
            time.sleep(0.1)
        self.fail(f"process still alive: {needle}")


class TestHappyPath(SVBase):
    def test_freeze_then_run_passes(self):
        digest = self.freeze_ok()
        self.assertIn("ok   C1 test", self.sv("check", M).stdout)
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 1)
        self.assertIn("FAIL C1", r.stdout)
        self.assertFalse(self.evid()["passed"])
        self.answer("42")   # write the implementation, not the test
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 0)
        self.assertIn("PASSED (1 checks, 0 for the Hokage)", r.stdout)
        ev = self.evid()
        self.assertTrue(ev["passed"])
        self.assertEqual(ev["lock"], digest)
        self.assertEqual(ev["changed"], [])
        self.assertEqual(ev["unproven"], [])
        self.assertEqual(len(ev["checks"]), 1)
        self.assertTrue(ev["checks"][0]["passed"])
        self.assertEqual(ev["checks"][0]["exit"], 0)
        self.assertIn("commit", ev)
        self.assertIn("finished_at", ev)
        lock = self.lockfile()
        self.assertIn(f"{M}/spec.md", lock["files"])
        self.assertIn("test/x.py", lock["files"])
        self.assertIn(f"{M}/acceptance.json", lock["files"])

    def test_freeze_last_line_is_digest(self):
        digest = self.freeze_ok()
        r = self.sv("run", M, "--lock", digest)  # smoke the digest against the file
        data = open(os.path.join(self.root, M, "acceptance.lock.json"), "rb").read()
        self.assertEqual(hashlib.sha256(data).hexdigest(), digest)

    def test_check_writes_nothing(self):
        self.spec("C1")
        self.w("test/x.py", "print('WRONG'); raise SystemExit(1)\n")
        self.accept(FAIL_CHECK)
        self.assertEqual(self.sv("check", M).returncode, 1)
        self.assertFalse(os.path.exists(os.path.join(self.root, M, "acceptance.lock.json")))
        self.assertFalse(os.path.exists(os.path.join(self.root, M, "evidence.json")))


class TestTamper(SVBase):
    def test_edited_frozen_test_gives_3(self):
        digest = self.freeze_ok()
        self.w("test/x.py", RUNNER + "# tampered\n")
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 3)
        self.assertIn("test/x.py", r.stderr)
        self.assertFalse(self.evid()["passed"])
        self.assertEqual(self.evid()["changed"], ["test/x.py"])

    def test_edited_acceptance_plan_and_lock_gives_3(self):
        digest = self.freeze_ok()
        c = FAIL_CHECK.copy(); c["text"] = "tampered"
        self.accept(c)
        self.spec("C1", "C2")  # plan edited too
        self.tamper_lock_hashes()
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 3)
        self.assertFalse(self.evid()["passed"])
        self.assertEqual(self.evid()["changed"], ["acceptance.lock.json"])

    def test_wrong_digest_gives_3(self):
        self.freeze_ok()
        r = self.sv("run", M, "--lock", "0" * 64)
        self.assertEqual(r.returncode, 3)
        self.assertFalse(self.evid()["passed"])

    def test_deleted_frozen_file_gives_3(self):
        digest = self.freeze_ok()
        os.remove(os.path.join(self.root, "test/x.py"))
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 3)
        self.assertIn("test/x.py", r.stderr)
        self.assertFalse(self.evid()["passed"])

    def test_check_modifying_frozen_file(self):
        self.spec("C1")
        self.w("test/x.py", PASSING)
        c = {"clause": "C1", "text": "t", "kind": "command",
             "command": "echo hacked > test/x.py", "files": ["test/x.py"],
             "before": "pass", "timeout": 60}
        self.accept(c)
        for cmd in ("check", "freeze"):
            self.w("test/x.py", PASSING)
            r = self.sv(cmd, M)
            self.assertEqual(r.returncode, 1)
            self.assertIn("test/x.py", r.stderr)
        self.assertFalse(os.path.exists(os.path.join(self.root, M, "acceptance.lock.json")))

    def tampering_run(self, target):
        """A check that behaves at freeze time, then edits a frozen file once the build exists."""
        self.spec("C1")
        self.w("test/x.py", PASSING)
        self.accept({"clause": "C1", "text": "t", "kind": "command", "files": ["test/x.py"], "before": "pass",
                     "command": f"test ! -f src/answer.txt || echo ' ' >> {target}"})
        digest = self.sv("freeze", M).stdout.strip().split()[-1]
        self.answer("42")
        self.assertEqual(self.sv("run", M, "--lock", digest).returncode, 3)
        self.assertFalse(self.evid()["passed"])
        return self.evid()["changed"]

    def test_run_that_edits_a_frozen_file_gives_3(self):
        self.assertEqual(self.tampering_run("test/x.py"), ["test/x.py"])

    def test_run_that_edits_the_lock_gives_3(self):
        self.assertEqual(self.tampering_run(f"{M}/acceptance.lock.json"), ["acceptance.lock.json"])

    def test_works_from_inside_the_mission_folder_and_through_a_symlink(self):
        self.freeze_ok()
        link = os.path.join(self.tmp, "link")
        os.symlink(self.root, link)
        r = self.sv("check", os.path.join(link, M))
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_old_passing_evidence_replaced_on_fail(self):
        digest = self.freeze_ok()
        self.answer("42")
        self.assertEqual(self.sv("run", M, "--lock", digest).returncode, 0)
        self.assertTrue(self.evid()["passed"])
        self.answer("43")   # code regressed; frozen test untouched
        self.assertEqual(self.sv("run", M, "--lock", digest).returncode, 1)
        self.assertFalse(self.evid()["passed"])

    def test_old_passing_evidence_replaced_on_tamper(self):
        digest = self.freeze_ok()
        self.answer("42")
        self.assertEqual(self.sv("run", M, "--lock", digest).returncode, 0)
        self.w("test/x.py", RUNNER + "# edit\n")
        self.assertEqual(self.sv("run", M, "--lock", digest).returncode, 3)
        self.assertFalse(self.evid()["passed"])


class TestFreeze(SVBase):
    def test_wrong_before_result_no_lock(self):
        self.spec("C1")
        self.w("test/x.py", PASSING)
        self.accept(FAIL_CHECK)  # says fail, actually passes
        r = self.sv("freeze", M)
        self.assertEqual(r.returncode, 1)
        self.assertIn("BAD  C1", r.stdout)
        self.assertFalse(os.path.exists(os.path.join(self.root, M, "acceptance.lock.json")))

    def test_passing_check_that_prints_the_failure_text_is_not_a_failure(self):
        self.spec("C1")
        self.w("test/x.py", "print('NOT READY')\n")
        self.accept(FAIL_CHECK)
        r = self.sv("freeze", M)
        self.assertEqual(r.returncode, 1)
        self.assertIn("passes already", r.stdout)

    def test_fails_for_wrong_reason(self):
        self.spec("C1")
        self.w("test/x.py", "print('WRONG'); raise SystemExit(1)\n")
        self.accept(FAIL_CHECK)
        r = self.sv("freeze", M)
        self.assertEqual(r.returncode, 1)
        self.assertIn("fails_with not found", r.stdout)
        self.assertFalse(os.path.exists(os.path.join(self.root, M, "acceptance.lock.json")))

    def test_command_not_found_is_bad_even_if_fails_with_matches(self):
        self.spec("C1")
        self.w("test/x.py", PASSING)
        c = FAIL_CHECK.copy()
        c["command"] = "definitely-not-a-real-command-xyz"
        c["fails_with"] = "command not found"
        self.accept(c)
        self.assertEqual(self.sv("freeze", M).returncode, 1)

    def test_fails_with_found_after_4000_chars(self):
        self.spec("C1")
        self.w("test/x.py", "print('x' * 5000); print('NOT READY'); raise SystemExit(1)\n")
        self.accept(FAIL_CHECK)
        r = self.sv("freeze", M)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_refreeze_rules(self):
        digest = self.freeze_ok()
        self.assertEqual(self.sv("freeze", M).returncode, 2)
        self.assertIn("already exists", self.sv("freeze", M).stderr)
        self.assertEqual(self.sv("freeze", M, "--again", "").returncode, 2)
        # check still fails as required -> refreeze ok, nothing unproven
        r = self.sv("freeze", M, "--again", "no-op refreeze")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertNotIn("WARN", r.stdout)
        self.assertEqual(self.lockfile()["unproven"], [])
        # now the before=fail check passes already -> unproven
        self.w("test/x.py", PASSING)
        r = self.sv("freeze", M, "--again", "corrected the test after code existed")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("WARN C1", r.stdout)
        self.assertIn("never seen failing", r.stdout)
        self.assertEqual(self.lockfile()["again"], "corrected the test after code existed")
        self.assertEqual(self.lockfile()["unproven"], ["C1: python3 test/x.py"])
        new_digest = r.stdout.strip().split()[-1]
        r = self.sv("run", M, "--lock", new_digest)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("WARN unproven", r.stdout)
        self.assertEqual(self.evid()["unproven"], ["C1: python3 test/x.py"])

    def test_again_without_lock_is_error(self):
        self.spec("C1"); self.w("test/x.py", FAILING); self.accept(FAIL_CHECK)
        self.assertEqual(self.sv("freeze", M, "--again", "why").returncode, 2)

    def test_freeze_removes_old_evidence(self):
        digest = self.freeze_ok()
        self.w("test/x.py", PASSING)
        self.sv("run", M, "--lock", digest)
        self.assertTrue(os.path.exists(os.path.join(self.root, M, "evidence.json")))
        self.w("test/x.py", "print('NOT READY'); raise SystemExit(2)\n")  # still fails as required
        r = self.sv("freeze", M, "--again", "repro")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertFalse(os.path.exists(os.path.join(self.root, M, "evidence.json")))


class TestRunning(SVBase):
    def test_timeout_and_child_killed(self):
        self.spec("C1")
        self.w("test/x.py", "pass\n")
        c = PASS_CHECK.copy(); c["command"] = "sleep 30"; c["timeout"] = 1
        self.accept(c)
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 1)
        self.assertIn("timed out", r.stdout)
        self.no_sleep()

    def test_background_child_does_not_hang(self):
        self.spec("C1")
        self.w("test/x.py", "pass\n")
        c = PASS_CHECK.copy(); c["command"] = "sleep 30 & echo done"
        self.accept(c)
        t0 = time.monotonic()
        r = self.sv("check", M)
        self.assertLess(time.monotonic() - t0, 30)
        self.assertEqual(r.returncode, 0, r.stdout)
        self.no_sleep()

    def test_failing_check_in_run_others_still_run(self):
        self.spec("C1", "C2")
        gate = 'import sys\nraise SystemExit(0 if open("src/%s.txt").read().strip() == "go" else 1)\n'
        self.w("test/x.py", gate % "a")
        self.w("test/y.py", gate % "b")
        self.w("src/a.txt", "go\n")
        self.w("src/b.txt", "go\n")
        c1 = {"clause": "C1", "text": "a", "kind": "test",
              "command": "python3 test/x.py", "files": ["test/x.py"], "before": "pass", "timeout": 60}
        c2 = {"clause": "C2", "text": "b", "kind": "test",
              "command": "python3 test/y.py", "files": ["test/y.py"], "before": "pass", "timeout": 60}
        self.accept(c1, c2)
        r = self.sv("freeze", M)
        self.assertEqual(r.returncode, 0)
        digest = r.stdout.strip().split()[-1]
        self.w("src/a.txt", "stop\n")   # regression in code only, frozen files untouched
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 1)
        self.assertIn("FAIL C1", r.stdout)
        self.assertIn("PASS C2", r.stdout)
        ev = self.evid()
        self.assertEqual(len(ev["checks"]), 2)
        self.assertEqual([c["passed"] for c in ev["checks"]], [False, True])

    def test_timeout_exit_null_in_evidence(self):
        self.spec("C1")
        c = {"clause": "C1", "text": "t", "kind": "command",
             "command": "if [ -f flag ]; then sleep 30; else echo waiting; fi",
             "before": "pass", "timeout": 1}
        self.accept(c)
        r = self.sv("freeze", M)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        digest = r.stdout.strip().split()[-1]
        self.w("flag", "go")
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 1)
        rec = self.evid()["checks"][0]
        self.assertTrue(rec["timed_out"])
        self.assertIsNone(rec["exit"])
        self.no_sleep()

    def test_evidence_records_check_details(self):
        digest = self.freeze_ok()
        self.answer("43")
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 1)
        rec = self.evid()["checks"][0]
        self.assertEqual(rec["exit"], 1)
        self.assertFalse(rec["timed_out"])
        self.assertEqual(rec["kind"], "test")
        self.assertIsInstance(rec["seconds"], float)
        self.assertIn("NOT READY", rec["output"])

    def test_dirty_paths_in_evidence(self):
        digest = self.freeze_ok()
        self.w("test/x.py", PASSING)
        self.w("untracked.txt", "hi\n")
        self.sv("run", M, "--lock", digest)
        self.assertIn("untracked.txt", self.evid()["dirty"])
        self.assertNotIn(f"{M}/evidence.json", self.evid()["dirty"])


class TestValidation(SVBase):
    def test_check_clause_not_in_plan(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        c = FAIL_CHECK.copy(); c["clause"] = "C9"
        self.accept(FAIL_CHECK, c)
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("C9 is not in the plan", r.stderr)

    def test_plan_clause_without_check(self):
        self.spec("C1", "C2")
        self.w("test/x.py", FAILING)
        self.accept(FAIL_CHECK)
        self.assertEqual(self.sv("check", M).returncode, 2)
        self.assertIn("C2 has no check", self.sv("check", M).stderr)

    def test_no_plan_file(self):
        self.w("test/x.py", FAILING)
        self.accept(FAIL_CHECK)
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("spec.md and/or plan.md", r.stderr)

    def test_plan_without_clauses(self):
        self.w(f"{M}/spec.md", "no clauses here\n")
        self.w("test/x.py", FAILING)
        self.accept(FAIL_CHECK)
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("no C<n> clauses", r.stderr)

    def test_all_human_rejected(self):
        self.spec("C1")
        self.accept({"clause": "C1", "text": "nods at it", "kind": "human"})
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("non-human", r.stderr)

    def test_human_has_no_command_fields(self):
        self.spec("C1", "C2")
        self.w("test/x.py", FAILING)
        self.accept(FAIL_CHECK, {"clause": "C2", "text": "demo", "kind": "human", "command": "true"})
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("human check must not have", r.stderr)

    def test_path_escape_dotdot(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        c = FAIL_CHECK.copy(); c["files"] = ["../secret.py"]
        self.accept(c)
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("bad file path", r.stderr)

    def test_path_escape_symlink(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        outside = os.path.join(self.tmp, "outside.py")
        with open(outside, "w") as f: f.write("pass\n")
        os.symlink(outside, os.path.join(self.root, "link.py"))
        c = FAIL_CHECK.copy(); c["files"] = ["link.py"]
        self.accept(c)
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("inside the repo", r.stderr)

    def test_tool_output_files_rejected(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        for name in ("acceptance.lock.json", "evidence.json"):
            c = FAIL_CHECK.copy(); c["files"] = [name]
            self.accept(c)
            r = self.sv("check", M)
            self.assertEqual(r.returncode, 2, name)
            self.assertIn("tool output", r.stderr)

    def test_test_kind_requires_files(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        c = FAIL_CHECK.copy(); del c["files"]
        self.accept(c)
        self.assertIn("requires a non-empty files list", self.sv("check", M).stderr)

    def test_before_pass_with_fails_with_rejected(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        c = FAIL_CHECK.copy(); c["before"] = "pass"
        self.accept(c)
        self.assertIn("must not have fails_with", self.sv("check", M).stderr)

    def test_before_fail_requires_fails_with(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        c = FAIL_CHECK.copy(); del c["fails_with"]
        self.accept(c)
        self.assertIn("requires a non-empty string fails_with", self.sv("check", M).stderr)

    def test_timeout_must_be_positive_number(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        c = FAIL_CHECK.copy(); c["timeout"] = True
        self.accept(c)
        self.assertIn("timeout", self.sv("check", M).stderr)
        c["timeout"] = -1
        self.accept(c)
        self.assertIn("timeout", self.sv("check", M).stderr)

    def test_malformed_json_no_traceback(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        self.w(f"{M}/acceptance.json", "{not json")
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertNotIn("Traceback", r.stderr)
        self.assertIn("malformed JSON", r.stderr)

    def test_wrong_types_no_traceback(self):
        self.spec("C1")
        for payload in ('{"checks": "no"}', '{"checks": []}', '{"checks": ["x"]}', '[]'):
            self.w(f"{M}/acceptance.json", payload)
            r = self.sv("check", M)
            self.assertEqual(r.returncode, 2, payload)
            self.assertNotIn("Traceback", r.stderr)

    def test_unknown_key_rejected(self):
        self.spec("C1")
        self.w("test/x.py", FAILING)
        c = FAIL_CHECK.copy(); c["comand"] = "typo"
        self.accept(c)
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("unknown key(s): comand", r.stderr)

    def test_missing_folder_not_git_missing_acceptance(self):
        self.assertEqual(self.sv("check", "nope").returncode, 2)
        self.assertNotIn("Traceback", self.sv("check", "nope").stderr)
        plain = os.path.join(self.tmp, "notarepo")
        os.makedirs(plain)
        self.assertEqual(self.sv("check", os.path.relpath(plain, self.root)).returncode, 2)
        self.spec("C1")
        r = self.sv("check", M)
        self.assertEqual(r.returncode, 2)
        self.assertIn("missing acceptance.json", r.stderr)

    def test_bad_usage(self):
        self.spec("C1"); self.w("test/x.py", FAILING); self.accept(FAIL_CHECK)
        self.assertEqual(self.sv("bogus", M).returncode, 2)
        self.assertEqual(self.sv("run", M).returncode, 2)
        self.assertEqual(self.sv("check", M, "--lock", "x").returncode, 2)
        self.assertEqual(self.sv("freeze", M, "--lock", "x").returncode, 2)
        self.assertEqual(self.sv("check", "--lock").returncode, 2)
        self.assertIn("--lock", self.sv("run", M).stderr)


class TestHuman(SVBase):
    def test_human_listed_never_in_checks(self):
        digest = self.freeze_ok()
        self.spec("C1", "C2")
        h = {"clause": "C2", "text": "the Hokage nods", "kind": "human"}
        lock = self.lockfile()
        with open(os.path.join(self.root, M, "acceptance.json")) as f:
            data = json.load(f)
        data["checks"].append(h)
        self.accept(*data["checks"])
        lock["files"][f"{M}/acceptance.json"] = hashlib.sha256(
            open(os.path.join(self.root, M, "acceptance.json"), "rb").read()).hexdigest()
        lock["files"][f"{M}/spec.md"] = hashlib.sha256(
            open(os.path.join(self.root, M, "spec.md"), "rb").read()).hexdigest()
        with open(os.path.join(self.root, M, "acceptance.lock.json"), "w") as f:
            json.dump(lock, f, indent=2, sort_keys=True)
        digest = hashlib.sha256(
            open(os.path.join(self.root, M, "acceptance.lock.json"), "rb").read()).hexdigest()
        self.answer("42")
        r = self.sv("run", M, "--lock", digest)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("HOKAGE C2: the Hokage nods", r.stdout)
        ev = self.evid()
        self.assertEqual(ev["human"], [{"clause": "C2", "text": "the Hokage nods"}])
        self.assertEqual([c["clause"] for c in ev["checks"]], ["C1"])
        self.assertIn("(1 checks, 1 for the Hokage)", r.stdout)


if __name__ == "__main__":
    unittest.main(verbosity=2)
