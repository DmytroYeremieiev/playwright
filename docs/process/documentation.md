# Documentation — what stays in sync, and how

Documents move in the same change as the code they describe. A document
that is allowed to lag is a document that lies; the rules below say which
document owns which fact so that no fact is recorded twice and none is
recorded nowhere.

## Who owns which fact

| Fact | Owner document |
|---|---|
| what the product is for, who uses it, how success is measured | [00-project-charter.md](../00-project-charter.md) |
| a choice the owner made and why | its canonical record, indexed by [01-decision-log.md](../01-decision-log.md) |
| motivations and constraints, with sources | identified charter sections or extracted shared references |
| an obligation and its acceptance condition | its existing approved plan, flow or shared requirement record |
| intended technical behavior and the decisions it implements | its owning plan, flow or specification record |
| observed evidence and its limitations | the task's single verification record or a linked evidence record |
| what is being built, in what order, how it is reviewed | [02-roadmap.md](../02-roadmap.md) and the bucket plans |
| what was deferred with no home | [03-backlog.md](../03-backlog.md) |
| what a word means | [vocabulary/README.md](../vocabulary/README.md) |
| how a mechanism works end to end | a page under `docs/architecture/` or `docs/vocabulary/` |
| required states of a critical journey and the evidence that tests them | a flow doc, registered in [critical-paths.md](../critical-paths.md) |
| an app's or package's role, files, exports, environment, commands, gotchas | that app's or package's `README.md` |
| commands and structure an agent needs daily | [AGENTS.md](../../AGENTS.md) |
| recovery objectives, service signals, retention and the operational commands and owners | the owning app's or deployment's `README.md`; the requirements in the plan, per [operations.md](operations.md) |
| a plain-language answer for the people who run the product | [user-Q&A.md](../user-Q&A.md) |

## READMEs

Every app and package carries a one-line `description` in its manifest
(`package.json` or the stack's equivalent) and a `README.md` in this
fixed order, so an agent finds the same thing in the same place:

1. **Role and decisions** — what it is, the `D#` it implements.
2. **Key files** — the handful a reader opens first.
3. **Exports / endpoints** — what other code may import or call.
4. **Environment and secrets** — variable and secret NAMES, never values.
5. **Commands** — how to run, test, build it.
6. **Agent gotchas** — the non-obvious facts that cost someone an hour.

A new app or package gets both at creation time. An edit that adds,
renames or removes an endpoint, export, environment variable, file or
gotcha updates the README in the same change. READMEs state only facts
verifiable in the code; when they disagree, the code is right and the
README is the bug.

## Behavior-reference pages

A page that describes how a mechanism works (when money is collected,
where a record lives, how clients and the server stay in sync) is named
in the owning package's README and in AGENTS.md. Any change to the
machinery it describes updates the page in the same change; its claims
must stay verifiable against code and tests. Such a page may be written
for a later marketing or support reader as well as for agents; that does
not loosen the rule.

## Flow docs

Critical paths are specified by flow docs: required states, transitions
and invariants approved before tests are written, with links to the
plan, decisions or owner rulings. Tests derive their assertions from
these requirements. Generated results, screenshots and request or event
records show what the tested build did; they do not change what it is
required to do. Resolve discrepancies against the approved specification
and rulings. This applies to UI, API and worker journeys; visual evidence
is needed only for visible states. [critical-paths.md](../critical-paths.md)
is the registry — a flow doc not listed there does not exist as far as
process is concerned. Format and authority: [flows.md](flows.md).

## The human-only Q&A

[user-Q&A.md](../user-Q&A.md) answers questions in the words of the
people who run the product, present tense, and may describe ruled
behavior as if already built. It is never a source of truth. Agents
have exactly one obligation toward it: when a change to existing logic
would make an answer wrong, update that answer in the same change.
Otherwise they neither cite it nor touch it.

Keep the present tense for approved behavior that has not yet been
built. The file's header explains this distinction to people who use
the product.

## Original ideas

Drafts a bucket started from are kept untouched under its
`original-idea/` folder with a README saying where each came from, what
it proposed and what became of it, including errata left uncorrected in
the original. They are read for where an idea came from, never for what
to build.

## Decision navigation

Follow [traceability.md](traceability.md) for identities, relationships and
reasoning. Use [Markdown templates](../documentation/templates/README.md)
and [Obsidian](../obsidian.md) for ordinary links, backlinks and a focused
local graph. Relationship meanings remain in the body. Core navigation
works with all community plugins disabled; labeled graphs are optional.

## Optional: a knowledge map

A project may index its business documents into a graph for querying
(the source project used Neo4j with a coverage audit). If one exists,
AGENTS.md names the refresh command, and the rule is: refresh after
changing indexed documents, report a failed refresh rather than claiming
the map is current, and never classify missing business content as
excluded merely to pass the audit.
