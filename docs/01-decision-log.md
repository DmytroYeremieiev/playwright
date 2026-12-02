# Decision Log

This registry points to each confirmed decision's single authoritative
record. Separate [decision pages](decisions/README.md) are the default;
compact records may live below. Rationale, status and approval evidence
belong to the record, not a second copy in this table. Procedure:
[decisions](process/decisions.md); content: [traceability](process/traceability.md).

No product decisions have been confirmed in this template. Allocate the
next unused D number only on owner confirmation; examples and placeholders
are not allocations. Existing repositories preserve their actual records.

| ID | Title | Canonical record |
|---|---|---|

## How to add an entry

Use the [decision template](documentation/templates/decision.md) or
[compact template](documentation/templates/compact-decision.md). Record the
owner's date and approval source, add a registry row, and provide the
permanent `decision-dN` target. For a separate page, that target forwards
to the canonical page; for a compact record, it is the record's heading.

The following is an unallocated structural example, not a real decision:

```markdown
| D<number> | <readable title> | [D<number>](decisions/D<number>-title.md) |

## decision-d<number>

Canonical record: [D<number> — <title>](decisions/D<number>-title.md).
```

Do not replace an existing log with this empty skeleton. Keep its old
IDs, approval sources and `decision-dN` targets. Extract records with
forwarding links only when useful. Changes of mind require a newly
confirmed successor; preserve the original reasoning and identify partial
supersession precisely. Mere citation does not require reconfirmation.

## Compact records

Insert the compact template here when the full chain fits on one page.
Until confirmation, keep its ID unallocated and status Draft.
