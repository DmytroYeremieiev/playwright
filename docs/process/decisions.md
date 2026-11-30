# Decisions — the log, rulings and the register

## The decision log

[docs/01-decision-log.md](../01-decision-log.md) is the registry: number,
readable title and link to exactly one authoritative record. Separate
pages under [docs/decisions/](../decisions/README.md) are the default;
compact complete records may live inline in the log. The record owns the
choice, rationale, status and approval evidence; the registry does not
copy them. Significant choices follow the
[traceability contract](traceability.md#record).

- **Numbering.** Entries are `D1`, `D2`, … in the order they were
  confirmed. Numbers are never reused. Preserve each `decision-dN`
  target, including legacy HTML anchors. New entries use an ID-only
  heading such as `## decision-d12` for navigation in both readers;
  it holds the compact record or forwards to the separate page.
- **Confirmation.** A decision enters the registry only once the owner confirmed
  it. Its canonical record holds the date and approval source:
  `Confirmed <YYYY-MM-DD>`. Drafts have no allocated `D#`.
  Record a durable ruling immediately; it does not wait for plan confirmation.
- **Never edited in place.** A change of mind is a newly confirmed decision;
  the old record's status becomes `Superseded by D#, <date>` with a link,
  and its original choice is struck through but remains readable with its
  rationale and approval. A partial change is `superseded in part by D#`
  with the changed scope stated explicitly; strike only that portion.
  A replacement draft does not supersede anything. The new record links
  back to the prior decision. Preserve history and old link targets.
- **Re-verification.** When a bucket's work changes a decision, or
  challenges it (an assumption behind it no longer holds, an unforeseen
  case appears), the plan lists it under "Decisions touched" and the
  checkpoint restates it; the owner confirms it still holds
  (`reaffirmed <date>`) or supersedes it with a new decision. A decision
  the bucket merely relies on is cited where it applies and not
  re-confirmed — asking for the same confirmation every bucket makes
  confirmations worthless.
- **What belongs there.** Choices that shape the product or the code for
  a long time: the stack, the data model's axes, the tenancy model, an
  authority rule, a process rule the owner laid down. A choice an agent
  made within a plan's latitude goes in the plan's Built section, not the
  log.

## Rulings while a bucket is being planned

Planning questions and approved rulings have different states. Record a
ruling's substance in one authoritative place, with links elsewhere:

1. Each question lives in the plan's "Risks and open questions" section
   or an optional `open-questions.md`. It has a permanent **Rule ID**
   immediately after its heading and a matching lowercase anchor
   (`Q4`, `q4`). Keep the ID and anchor when renaming a heading; never
   renumber or reuse them. Cite the actual file and anchor. An ID or
   date alone is not approval.
2. When the owner rules, mark the heading `RULED <YYYY-MM-DD>` and add
   a **Ruled (owner, <YYYY-MM-DD>)** paragraph with the approval source.
   For a durable product or process decision, immediately add the next
   `D#` to the registry and link to its canonical record from that
   paragraph; that record owns the ruling's substance. A ruling is durable
   when a later bucket
   could rely on it, or when it constrains code or documents outside
   this bucket; when in doubt, treat it as durable. A clarification
   affecting only this bucket stays in the dated question paragraph in
   the owner's terms.
   It needs no duplicate decision-log entry or amendment register.
3. A bucket-only clarification cannot contradict a confirmed decision.
   Such a change needs a new superseding `D#`. An amended local ruling
   adds a dated `AMENDED` paragraph and keeps its earlier text. Preserve
   all earlier records, approval evidence and permanent anchors.
4. At plan confirmation, check that the plan cites the current decisions
   and dated local rulings. Confirm any unresolved requirements before
   implementing them. There is no later promotion step or pending-status
   annotation to copy between records.

A ruling approves its stated requirement. It does not itself authorize
implementation, accept a build or permit release. The plan's scope and
[delivery authorization](commits.md#the-authorization-table) are separate.
Existing historical amendment registers remain evidence of their original
process; do not rewrite or delete them to fit this procedure.

## How to raise a question

An agent that hits a product question does not pick an answer. It writes
the question as a register item (or, for a small bucket, under the plan's
"Risks and open questions") with:

- where the sources disagree or where the gap is, in one paragraph;
- the options, with what each costs;
- one recommendation, stated as such.

Then it stops that line of work and asks. Record a chat answer and its
approval source in the authoritative location in the same session; chat
alone is not the repository record.
