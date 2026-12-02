# Critical paths

Every critical path in the product is specified by a **flow doc** — a
`<flow>.flow.md` state map beside its live test (the walk). Required
states, transitions and invariants are approved before the test is
written. The walk derives its assertions from those requirements and
generates evidence after they pass: screenshots for visible states,
request/response or event records for API and worker states. Format and
authority:
[process/flows.md](process/flows.md).

This file is the front door and the definition: **a flow doc not listed
here doesn't exist as far as process is concerned.** Adding a flow means
adding a row; retiring a flow deletes its doc, assets and row in the same
increment. A change that adds or retires a flow, or alters a state a
flow doc shows, updates the doc and its row in that same change.

## Registry

Status: ✅ active (approved requirements and a passing walk) · 🔜 planned
(requirements or test coverage still pending; reserve the path and link
it once the doc exists).

| Flow | States or screens | Doc |
|---|---|---|
| 🔜 <First flow> (`<confirmed first-flow decision link>`) | <actor/process> · <state> → <state> | `<app>/e2e/live/<flow>.flow.md` |

## Out of scope by ruling

<Things that look like flows but are not paths — a permissions matrix, a
property such as "no untranslated string", a page that only lists
records — listed here with the date so nobody re-proposes them without a
new reason.>

## Known coverage gaps

<Required states or transitions without a passing walk, and what would
close each gap. Keep the requirements in the flow doc while coverage is
missing.>

### Known gaps in the visual drift gate

<Screens the screenshot gate cannot cover yet, with what would close the
gap. API and worker-only states need no visual gate.>
