---
name: shinobi-learn
description: Learn a project for the shinobi agents (stack, repos, flows, ground-truth sources, invariants, how to verify) and write the project principles plus a seeded lessons ledger. Run once per new project, and again to refresh.
disable-model-invocation: true
argument-hint: "[project folder, default: current folder]"
---

Learn the project in `$ARGUMENTS` (default: the current folder) for the shinobi agents. Read-only on every repo. Everything you write is local only: never commit, push or open a PR, and never write a credential value anywhere.

## 1. Where the files go

- If a principles file already exists (a `CLAUDE.md` or `CLAUDE.local.md` that starts with a shinobi principles heading), update it in place and keep every line already marked `checked`; the `.shinobi/` folder is the one it names.
- New project, folder is a git repo: write `CLAUDE.local.md` and `.shinobi/` there, and add both to `.git/info/exclude`.
- New project, folder is not a git repo (a workspace of repos): write `CLAUDE.md` and `.shinobi/` there.

## 2. Read (delegate wide reading to Explore subagents; keep your own context small)

README and any `CLAUDE.md`/`AGENTS.md`, manifests (`package.json`, `mix.exs`, `go.mod`, ...), CI config, docker-compose, the list of repos, `docs/` and ADRs, env file **names** (never values), the tracker project description, and the last ~30 merged PRs with their reviews (`gh pr list --state merged --json number,title,author,reviews`), especially every `CHANGES_REQUESTED` review and its inline comments. Human reviewers only, not bots; if a reviewer's reviews look agent-written, say so in a ledger caveat line.

## 3. Write the principles file (120 lines max)

Sections: workspace and repo map; ground-truth order, naming the real documents (live data, then plan/decision docs, then ticket, then code); invariants; where credentials live (file path and variable names only) and the read-only rule; test oracles; **How to verify** (the exact test, lint, typecheck and live-check commands, read from the manifests and CI, not guessed).

Every claim ends with `source: file:line` and a status: `checked` (you opened the source, re-opened by you, never trusted from a subagent's line numbers) or `UNVERIFIED`. For a non-file source (a PR review, a `git remote`), name the PR or command as the source. Do not invent a command or invariant; leave it out, mark it UNVERIFIED, or write `not determined` (for example CI that lives in a repo not on disk).

Checker rules: cited paths resolve from the principles file's folder, so in a workspace of repos give every path a repo prefix. Write commands outside backticks (the checker reads backticked tokens ending in `.md`/`.ts`/`.json` as file paths). `How to verify`: prefer commands that write nothing; if a test run writes (coverage), say so or leave it out.

## 4. Seed `.shinobi/lessons.md` (10 entries max)

One line per miss a human reviewer caught: `date · PR · what was missed · why we missed it · check`. Keep an entry only if you can name a check for it (a test, a lint, or one rule line); drop the rest.

## 5. Confirm with the user

Ask at most 10 questions you could not answer from the sources, in one message. Strike or fix what they correct; lines they confirm become `checked`. Unconfirmed lines stay UNVERIFIED. Then run `python3 ~/.claude/agents/bin/shinobi-check` (every cited path must exist, files within caps) and fix every FAIL.

Finish with: files written, how many lines are UNVERIFIED, open questions.
