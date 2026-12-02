# Traceability — the reasons behind a decision

A link is a claim to examine, not proof. Start at a significant decision
and follow its purpose, obligation and reasoning; then inspect its
strongest objection and downstream effects. Use the
[templates](../documentation/templates/README.md) at their intended location.
[Decisions](decisions.md) owns confirmation and supersession; this page
owns the content contract and identity rules.

## Significance

Use the six answers below when any one of these applies:

- It sets or changes a product promise, including data or failure behavior.
- It constrains future work across components or later work.
- It makes a meaningful cost, security, reliability, maintenance or
  operational tradeoff.
- Reversal would require substantial rework, migration or coordination.
- The owner designates it significant.

Depth is proportionate: a sentence per answer can suffice. Explicit
unknowns are useful; blank fields and invented history are not. Routine
choices implementing a settled tradeoff within the approved plan's
latitude retain the Built workflow. Significance changes documentation
depth, not who may decide or authorize implementation, delivery or release.

## Record

The opening shows the choice, purpose, requirement, strongest known
objection and downstream effects. The record answers:

| Answer | What a reader can challenge |
|---|---|
| Purpose | Which motivation or constraint led here? Link its source, date/version and scope. |
| Obligation | Which authoritative requirement does this address, and how is satisfaction judged? |
| Reasoning | Why should this approach satisfy that obligation? State the causal argument. |
| Alternatives | What else was considered, why rejected, or what remains unevaluated? |
| Uncertainty | Which assumptions, objections and missing evidence remain? Include the strongest known objection. |
| Reconsideration | What observable change would make this choice worth revisiting? |

Also record status, approval source, consequences and history. A draft
says it is a draft. “None identified yet” is distinct from “none exist.”
Keep a proposed check, an observed result and its interpretation distinct;
name the tested content and limitations of obtained evidence. Approval is
not evidence of implementation. A specification/code mismatch is a defect
to investigate under the [two authority ladders](README.md).

## Record or link

Every role in the chain — motivation, constraint, requirement, decision,
specification, evidence — is either a record or a link, decided by one
question: *where does this concept's authoritative definition live?*

| Situation | Form | Why |
|---|---|---|
| An authoritative record already exists anywhere in the repository (a confirmed `D#`, another bucket's requirement, a behavior page, an earlier evidence record) | **Link** it, with the relationship word and one sentence on why it applies here | one definition; a copy drifts |
| Born in this plan, cited by nothing outside it | **Inline record** under its role; its heading is its address; no identity allocated | an identity is a promise to keep a thing findable forever — not made for something only this file reads |
| Born here and shared — cited from two or more files, a confirmed durable decision, or outliving the bucket (a behavior contract, an invariant later buckets rely on) | **Own file** with an identity; if it started inline, move it and leave a forwarding link at the old heading | it has become shared infrastructure |

Never both: one definition, everything else links. The test for a copy is
mechanical — the same sentence in two files means one of them is wrong.
Files are not required for every logical role; a small plan can hold the
entire chain inline.

## Relationships

| Originating record | Relationship written in its body | Target |
|---|---|---|
| Requirement | Motivated by / Constrained by | motivation / constraint |
| Decision | Addresses | requirement |
| Specification | Implements | decision |
| Objection | Challenges | decision, requirement or assumption |
| Evidence | Tests / Supports / Challenges | the precise claim examined |
| Confirmed replacement | Supersedes, with scope | prior decision |

Use labeled ordinary relative Markdown links. Backlinks supply reverse
discovery. A decision's curated downstream links are navigation aids that
must agree with originating records, never a second authoritative list.
A graph edge cannot replace an argument; compact records remain one file
node. See [Obsidian navigation](../obsidian.md).

## Identities

| Role | Identity | Allocation |
|---|---|---|
| Confirmed decision | `D1`, `D2`, … | repository-wide, owner confirmation order only |
| Motivation / constraint | `M1` / `C1`, … | repository-wide, next unused identity |
| New requirement / specification | `B4-R2` / `B4-S1` | originating bucket B4 plus local sequence |
| Project-originated requirement / specification | `P-R1` / `P-S1` | permanent project scope P plus local sequence |
| Existing planning question | actual file plus `#q1` | preserve original file/anchor qualification |

Allocate an identity only when a record is cited from another file or
confirmed as durable ([Record or link](#record-or-link)); an inline
record read only by its own plan keeps its heading and no identity.
P and B are distinct scopes. A moved B4-R2 remains B4-R2 even if many
buckets later use it. Titles and paths can change; identity and originating
scope cannot. Never reuse identities. A placeholder such as `<D#>` has no
allocation or approval. Example IDs start `EX-` and do not allocate product
IDs. Search the repository before allocating D/M/C; inspect definitions,
not every citation. Duplicate authoritative definitions are an error.

Use a permanent ID-only heading for new section targets (for example
`## b4-r2`) and put its readable title on the next line. Link to `#b4-r2`.
This keeps anchors readable in Obsidian and repository Markdown. Preserve
legacy HTML anchors such as `decision-dN`; when Obsidian needs a heading
target, add an ID-only heading at that same location without deleting the
old anchor. Test both readers after moving a record. Do not use an
Obsidian-only block reference as the sole permanent target.

## History

Move the authoritative statement and its source/approval/history together;
leave a forwarding link at the previous target. Keep only one authoritative
statement and preserve existing citations. Registry entries point to the
canonical record; a historical location may forward to it.

New significant decisions use this format. Existing adequate records remain
valid when merely cited. Enrich an older record when challenged or changed,
when an assumption fails or evidence changes, when missing reasoning blocks
current work, when a shared undocumented driver is needed, or when the owner
asks. Do not bulk-convert or ask for confirmation solely to improve format.

If historical rationale is missing, say so. Date a later explanation and
label it retrospective reasoning or current justification, with its source;
do not imply that it was the original reason or approval. A changed choice
requires [supersession](decisions.md).

## Review

1. Can a reader answer all six questions and find the strongest objection?
2. Are statements sourced and uncertain claims visibly uncertain?
3. Does every link reach the single authoritative item in both readers?
4. Do IDs retain their original scope, with no duplicate definitions?
5. Are approval, proposed checks, observations and shipped behavior distinct?
6. Are alternative explanations and a concrete reconsideration trigger present?
7. Are prior reasoning, approvals and links preserved when something changes?
