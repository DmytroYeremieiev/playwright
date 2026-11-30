# Consequential paths

A change under any path listed here is a consequential change by definition
([task.md §Consequential changes](process/task.md#consequential-changes)),
whatever the file type or diff size. The CI gate
`scripts/agent-hooks/consequential_paths.py` fails a commit range that
touches one of these paths unless a commit in the range carries a
`Consequential-evidence:` trailer naming the verification record. The gate
reads only the bullet lines below whose first element is a pattern in
backticks; `**` matches across directories, `*` within one.

## Template protection

- `scripts/agent-hooks/**` — the phase guard, startup hook, checkers and their tests
- `.agents/**` — the shared skill and the frozen-test manifest
- `.claude/**` — Claude Code hook registration and tester definition
- `.codex/**` — Codex hook registration and tester definition
- `.github/workflows/**` — the merge gate itself
- `docs/process/task.md` — task classes and the consequential definition
- `docs/process/testing.md` — test protection and separation of duties
- `docs/process/commits.md` — delivery authorization

## Product paths

Add one bullet per module when it exists, in the same form. The usual set:
payments and ledger, tenancy and permissions, availability and inventory,
and the migrations directory. Until then this section holds no patterns.
