# Writing — the words agents use

These rules apply to everything an agent writes that a person will read:
chat, code comments, documents, commit messages.

## The shared vocabulary

[docs/vocabulary/README.md](../vocabulary/README.md) is the product's
ubiquitous language: when a thing has a name there, both sides use THAT
name. Entries are one line; a concept that needs real explanation gets
its own page in the directory and a short entry pointing there.

- Link the term's decision (`D#`) when precision matters.
- The glossary records WORDS. Rules stay in canonical decision records
  indexed by the log; if an entry and a decision disagree, the decision is right and the entry is the
  bug.
- **Proposals come at the end of the exchange.** When an exchange
  stumbles on wording — one word used two ways, one concept under two
  names, a concept with no name — the agent proposes a new or amended
  entry at the END of that exchange, as a short block the owner can
  accept. It lands like any document change: with the increment that
  surfaced it, after the owner's go-ahead.
- **Deprecated words are listed on purpose**: "say X, not Y" entries
  record the collisions already paid for once.

## Plain language

Say the thing itself. "Individual tunable settings", not "knobs"; "the
rows a query returns", not "the result set's cardinality"; "the part of
the program that sends the request", not "the consumer".

This is a **lens, not a blocklist**. Before presenting any draft, re-read
it as a new reader who knows the product but not the agent's trade, and
translate proactively. The agent's own engineering register is the main
source of violations: the words that feel ordinary ("grain",
"arrangement", "surface", "primitive", "idempotent") are exactly the ones
to check. If a term would need a translation for a new reader, use the
translation as the term.

A term of the product's own domain (in hospitality: "folio", "cover") is
kept, but defined in the vocabulary at its first use.

## Phrasing that can be read two ways

Never use a word whose nearby readings diverge without qualifying it at
first use. In a multi-tenant platform, a bare "consumer" was read as the
tenants when it meant the calling programs; a bare "session" was read as
a login when it meant a table visit. Pick the unambiguous noun ("calling
program", "tenant", "visit"). When a term still needed explaining
mid-discussion, the fix is to reword the document it came from, not to
explain it in chat and move on.

## How an agent presents work

- **State, don't narrate.** Lead with what is now true, then what was
  verified and how, then what is not done. Options the agent did not
  pursue are not listed unless the owner must choose.
- **Report outcomes faithfully.** Failing tests are reported with their
  output; a skipped step is reported as skipped; "done" means verified.
- **Questions carry a recommendation.** An agent that asks presents one
  recommended answer and the reason, then the alternatives.
- **Dates are absolute** (`2026-10-19`), never "yesterday" or "last
  week", in every document.
- **Cite by anchor, not by heading.** `D12`, `open-questions.md#q4`,
  `plan.md#6-2a`; headings get renamed, anchors do not.

## Word budgets for always-loaded pages

Every agent reads AGENTS.md at the start of every conversation, and
Claude Code reads CLAUDE.md with it; a process page is read whenever a
bullet links to it. A page that grows past its budget crowds out the
rules it exists to carry, so each one has a ceiling, measured with
`wc -w`:

| Page | Budget |
|---|---|
| `AGENTS.md` | 1,200 words |
| `CLAUDE.md` | 300 words |
| each page under `docs/process/` | 4,000 words |

A change that takes a page over its budget needs an owner ruling in the
decision log before it lands; the ruling either raises the budget or
names what moves out. Changing a budget is itself a ruling, not an edit.
AGENTS.md states each rule once, in one bullet, and links the page that
holds the full rule; the page, not AGENTS.md, is where a rule grows.
