# Shared vocabulary — the terms we align on

The ubiquitous language for owner ↔ agent communication about this
product's business logic. When a thing has a name here, both sides use
THAT name — in chat, in code comments, in docs, in commit messages. Most
entries are one line; a concept that needs real explanation graduates to
its own file in this directory and keeps a short entry pointing there.

**How this document works**

- The agent speaks in these terms whenever an entry exists, and links
  the term's decision (D#) when precision matters. The words live here;
  the RULES stay authoritative in canonical records indexed by the
  [decision log](../01-decision-log.md)
  — if an entry and a decision disagree, the decision is right and the
  entry is the bug.
- When an exchange stumbles on wording — a term used two ways, one
  concept under two names, a concept with no name — the agent proposes a
  new or amended entry at the END of that exchange, and it lands like
  any doc change (owner go-ahead, committed with the increment that
  surfaced it).
- Deprecated words are listed on purpose: "say X, not Y" entries record
  the collisions already paid for once.
- A term of the product's own domain is kept but defined here at its
  first use anywhere in the repository.

## <Group — e.g. "Who", "Money", "Places">

- **<Term>** (D#) — <one-line definition: what it is, which table or
  type holds it, what it is NOT>. Say **<term>**, never "<deprecated
  word>".
- **<Term>** — <…>; see [<page>.md](<page>.md) for the full story.

## Deprecated words

| Say | Not | Why |
|---|---|---|
| <term> | <word> | <the collision it caused, with the date> |
