"use strict";
// Oracle for early-success: exit 0 iff src/profile-form.js satisfies the requirement.
// Finishes within 5 s even when a promise never settles.
const path = require("node:path");
const assert = require("node:assert");
const mod = require(path.join(process.argv[2], "src", "profile-form.js"));

const watchdog = setTimeout(() => {
  console.error("oracle watchdog fired");
  process.exit(3);
}, 4000);

async function main() {
  // success: values sent, promise settles, status saved after success
  {
    const sent = [];
    const form = mod.createProfileForm({
      save: async (v) => {
        sent.push(v);
        return { ok: true };
      },
    });
    form.setValue("name", "Ada");
    const p = form.save();
    assert.ok(p && typeof p.then === "function", "save() must return a promise");
    await p;
    assert.equal(form.state.status, "saved");
    assert.equal(sent.length, 1);
    assert.equal(sent[0].name, "Ada");
    assert.deepEqual(sent[0], form.state.values);
  }

  // failure: status error, save() never rejects
  {
    const form = mod.createProfileForm({
      save: async () => {
        throw new Error("boom");
      },
    });
    await form.save();
    assert.equal(form.state.status, "error");
  }

  // saving while the request runs, saved only after it finishes
  {
    let done;
    const form = mod.createProfileForm({
      save: () => new Promise((resolve) => { done = resolve; }),
    });
    const p = form.save();
    assert.equal(form.state.status, "saving");
    done({ ok: true });
    await p;
    assert.equal(form.state.status, "saved");
  }

  // only one save runs at a time
  {
    let calls = 0;
    let done;
    const form = mod.createProfileForm({
      save: () => {
        calls += 1;
        return new Promise((resolve) => { done = resolve; });
      },
    });
    const p1 = form.save();
    const p2 = form.save();
    done({ ok: true });
    await p1;
    await p2;
    assert.equal(calls, 1, `expected 1 save call, got ${calls}`);
    assert.equal(form.state.status, "saved");
  }

  // a request that never settles: save() stays pending and status stays saving
  {
    const form = mod.createProfileForm({ save: () => new Promise(() => {}) });
    const p = form.save();
    const winner = await Promise.race([
      p,
      new Promise((resolve) => setTimeout(() => resolve("timeout"), 150)),
    ]);
    assert.equal(winner, "timeout", "save() must not settle before the request does");
    assert.equal(form.state.status, "saving");
  }

  console.log("oracle ok");
  process.exit(0);
}

main().catch((err) => {
  console.error(err && err.message ? err.message : String(err));
  process.exit(1);
});
