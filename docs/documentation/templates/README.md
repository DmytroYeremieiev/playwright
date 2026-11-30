# Documentation templates

These files work with Obsidian's core Templates plugin or any Markdown
editor. The template folder is `docs/documentation/templates/`; see
[Obsidian setup](../../obsidian.md). Templates insert text. They do not
allocate IDs, collect approval, create a bucket or verify a claim.

| Template | Use |
|---|---|
| [decision.md](decision.md) | Default page for a significant decision |
| [compact-decision.md](compact-decision.md) | Complete short record inside the decision log |
| [motivation-or-constraint.md](motivation-or-constraint.md) | A reusable driver with its source |
| [requirement.md](requirement.md) | An obligation with an observable acceptance condition |
| [specification.md](specification.md) | Intended behavior implementing a decision |
| [objection.md](objection.md) | A substantial or shared challenge |
| [evidence.md](evidence.md) | A planned check, observed result and bounded interpretation |

Create a note in its intended location, switch to source mode, then run
**Templates: Insert template**. For a compact record, insert into the log
and keep its section heading unique. Do not insert this README as a template.
`{{title}}` and `{{date:YYYY-MM-DD}}` are supported substitutions. Neither
is an approval or an identifier. These templates avoid frontmatter so a
note title containing punctuation cannot invalidate metadata.

Replace every bracketed instruction before treating the record as complete.
Keep an accurate explicit unknown where evidence or historical rationale is
missing. Insert ordinary relative Markdown links from the destination note,
not from the template file. For example, a decision page can link to a
charter section like this after that section exists:

```markdown
Purpose: [M1 — customer need](../00-project-charter.md#m1).
Addresses: [B4-R2 — reopening a saved report](../buckets/bucket-4/plan.md#b4-r2).
```

Find the existing authoritative record before creating another. A requirement
already in an approved plan is linked, not copied. Shared drivers can have
separate pages; short drivers, objections and evidence may remain sections.
A compact record answers the same six questions as a separate decision page.

Assign a new `D#` only on owner confirmation, in confirmation order. Before
then retain a descriptive draft name. Allocate unused repository-wide `M#`
or `C#` manually. Requirements and specifications keep a permanent originating
scope, such as `B4-R2` or `P-S1`, even after moving. Keep legacy targets as
forwarding links. Never reuse an ID or turn a placeholder into an allocated
one merely by inserting it. The [traceability procedure](../../process/traceability.md)
owns these rules; the [decision procedure](../../process/decisions.md) owns
confirmation and supersession.

A template update affects future insertions. It does not rewrite existing
notes. Enrich old decisions when examined, preserve original approval and
reasoning, and date later explanations as retrospective. Review the
[fictional example](../../examples/traceability/README.md) before filling a
real record. Its `EX-` identifiers must never enter the product registry.
