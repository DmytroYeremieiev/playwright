# Agent hooks

Role: the scripts that enforce the separation of duties between tests
and implementation, report the startup state, and run the merge-gate
checks. Decisions: the enforcement-seed record
(`template_maintenance/bucket-template-enforcement-seed.md`, Q2, R1 to
R3) and the contracts under `../agent-contracts/`. The process rule they
implement is [testing.md §Strategy 2](../../docs/process/testing.md#strategy-2--separation-of-duties)
and [§How it is enforced here](../../docs/process/testing.md#how-it-is-enforced-here).

## Key files

| File | What it does |
|---|---|
| `phase-guard.py` | PreToolUse hook for the editing tools. Reads `.agents/phase` of the checkout that holds the target file: `tests` allows only test and fixture files, `implement` refuses them, absent means no restriction. |
| `session-start.py` | SessionStart hook: prints the `phase-guard: startup hook ran for <tool> …` banner with the phase state, then a `repository-context:` JSON line. |
| `checkout_state.py` | Shared lookup of the owning checkout and its phase. |
| `repository_context.py` | Normalizes `origin` and reports the repository-context evidence. |
| `check-cleanup-references.py` | Read-only check of local Markdown links and source contract citations. |
| `frozen_tests.py` | `freeze` writes `.agents/frozen-tests.json` under phase `tests`; `check` fails a tree or a commit range that changed a frozen test or fixture without a `Ruling:` trailer. |
| `consequential_paths.py` | Fails a commit range that touches a path in `docs/consequential-paths.md` without a `Consequential-evidence:` trailer. |
| `tester_tree.py` | `prepare` creates the tester's worktree at a base revision, copies extracts and stubs, sets and reads back `tests`, creates the private probe directory and prints the probe record; `cleanup` removes an unchanged empty probe directory, the phase file and the worktree. It prepares; only the tester's refused write proves the guard is live. |
| `test_*.py` | The regression suite; every test names the contract clause it proves. |

## Registration

| Piece | Claude Code | Codex |
|---|---|---|
| phase guard | `.claude/settings.json`, PreToolUse on Edit, Write, MultiEdit and NotebookEdit | `.codex/config.toml` (`[features] hooks = true`, `[[hooks.PreToolUse]]`) on `apply_patch`, `Edit` and `Write`; runs only once the project is trusted and the hook is trusted with `/hooks` |
| session start | `SessionStart` in `.claude/settings.json` | `[[hooks.SessionStart]]` in `.codex/config.toml` |
| tester | `.claude/agents/test-writer.md`, a subagent with a fresh context | `.codex/agents/test_writer.toml`, a custom agent spawned by name |
| spec-first skill | `.claude/skills/spec-first`, a link to `.agents/skills/spec-first` | read from `.agents/skills/`; invoke with `$spec-first` |

## What the guard does

In `tests`, only test files and fixtures may be written: the
specification under `docs/buckets/` is deliberately not writable, so the
tester cannot make the plan agree with its tests, and the tools' own
configuration files are not exempt either; only the phase file is. In
`implement`, test files and fixtures are read-only, because the expected
data a test compares against is part of the test. The guard sees the
editing tools only. A Bash event delivered to it exits 0 uninspected; a
write through a shell command is not refused at the tool call but fails
the merge gate through the frozen-test check. Paths are judged relative
to the checkout that holds them, so a worktree is its own checkout with
its own phase, never an exempt configuration folder. Checks include both
the named destination and the resolved entry that the operation changes:
parent-directory links are followed, a final file link is followed for
writes through it, and a patch that deletes or moves a file checks the
entry itself. A target outside every Git checkout has no phase
restriction; only startup reporting falls back to the hook installation's
checkout. A refused edit tells the agent to report the disagreement
instead of editing the test.

Test and fixture files are recognised by `TEST_PATTERNS` and
`FIXTURE_PATTERNS` at the top of `phase-guard.py`; a derived repository
extends them for its stack and keeps them in step with this page.

## What the mechanism cannot enforce

The review still checks: that the main session's prompt to the tester did
not describe the intended implementation (a leak through words, not
files); that the worked example the tests transcribe was ruled by the
owner rather than written by the same agent in the same session; that the
tester's context was in fact fresh; that a shell write to a test in
`implement` was not followed by a refreeze that hides it, which is why a
manifest change needs a `Ruling:` trailer; and that visual image hashes
match their owner approval record, since the guard cannot decide whether
a screenshot was approved. The guard does not constrain shell writes in
phase `tests`, or split approved requirements from generated evidence
inside a `.flow.md` file: the tester must leave those requirements
unchanged, and review checks that against the approved plan. Both tools
call their hooks a guardrail, not a security boundary. Startup delivery
alone does not prove edit-guard enforcement; `spec-first` probes that
separately with a deliberately refused write.

## Environment and secrets

None. The scripts read the checkout, `.agents/phase` and Git; nothing is
read from the process environment except what Python and Git need.

## Commands

See [AGENTS.md §Template tooling](../../AGENTS.md#template-tooling) for
the suite, the checkers and the gates.

## Agent gotchas

- A test in `scripts/agent-hooks/` that creates its fixture inside the
  real checkout reads the real checkout's phase; run the suite with
  `.agents/phase` absent or set to `implement`.
- `frozen_tests.py freeze` refuses unless the phase reads `tests`; a
  regenerated manifest needs a `Ruling:` trailer in the commit range.
- `tester_tree.py cleanup` keeps the worktree when it keeps the probe
  directory, so a changed or non-empty directory can be inspected.
