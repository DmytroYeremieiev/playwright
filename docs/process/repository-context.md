# Repository context — template maintenance or product work

Identify the repository before choosing a plan or recording a ruling.
The startup hook supplies checkout evidence; the agent applies this
procedure and the owner's explicit scope. Context reporting does not
change test protection or action permissions. The
[tools contract](../../scripts/agent-contracts/bucket-template-context-tools.md)
defines the startup output and cleanup reference checks.

## Choose and announce the context

After reporting the startup banner or its absence, establish and announce
the repository context before substantive work. When available, read the
hook's additional `repository-context: ` line. Its JSON object contains:

| Field | Meaning |
|---|---|
| `context` | The remote-based default: `template-maintenance`, `product` or `unresolved`. |
| `repository` | The normalized repository identity, without credentials, or `null` when unresolved. |
| `maintenance_history` | Whether the actual checkout contains a `template_maintenance` directory. |
| `check_adoption_record` | True for product context with that directory; tells the agent to read the README's saved answer. |

The hook inspects `origin` fetch URLs locally, with a timeout and no
network request or write. It uses the actual checkout selected by the
startup payload's working directory, or the process working directory
when no nonempty string directory is supplied. Subfolders, directory
symlinks and Git worktrees select their own physical checkout. The
installation checkout remains a fallback only for phase reporting;
it never supplies context for an unrelated working directory.

If context evidence is missing, or the checkout or remote changed,
inspect the fetch URL locally with `git remote get-url --all origin`.
Use `origin`, not a remote named `upstream`, the push destination, the
branch name or the checkout directory's name. Context inspection errors
leave the original startup banner available; they do not turn an unknown
repository into the canonical template.

The normalized canonical template identity is **github.com/ark-nets/ai-template**.
Compare the complete host, owner and repository, ignoring GitHub name
case, a final slash and an optional `.git` suffix. These common spellings
identify the same repository:

- `git@github.com:Ark-NeTs/ai-template.git`
- `ssh://git@github.com/Ark-NeTs/ai-template.git`
- `https://github.com/Ark-NeTs/ai-template.git`

A similar name or a URL containing that text is not a match. HTTP and
HTTPS URLs, SSH URLs and SCP-style SSH URLs are supported; user information
is removed from the reported identity. Equivalent fetch URLs may identify
one repository. An absent origin, malformed URL, local path, single-label
SSH alias, query or fragment, nonstandard URL port, Git inspection failure
or conflicting fetch identities leaves the context unresolved. Do not
print credentials or raw remote errors. Continue safe inspection; establish
the context with the owner before placing new records or offering cleanup.

| Repository identity | Default context | Startup statement |
|---|---|---|
| Canonical template | Template maintenance | "Context: template maintenance; origin is github.com/ark-nets/ai-template." |
| Another identifiable repository | Product work | "Context: product work; origin is <host/owner/repository>." |

Announce the context once per conversation after reading this evidence.
Report the hook's normalized `repository` value when available, without
credentials. Recheck when the checkout or remote changes. The owner's
explicit scope takes precedence:
a fork can be used to maintain the template, and a task in the canonical
repository can explicitly prepare a product. State that override and
apply the corresponding record locations. A remote is a useful default,
not evidence of approval for any action.

## Where work is recorded

| Context | Plans, rulings, progress and deferred work |
|---|---|
| Template maintenance | The relevant contract or work record under `template_maintenance/`; index new records in its README. Record new rulings and deferred work there, without filling the product's charter, decision log, roadmap or backlog with template repair history. |
| Product work | The product charter, decision log, roadmap, backlog and `docs/buckets/`, as described in [the document map](../README.md). |

The planning, testing and approval requirements still apply in both
contexts, scaled by [task class](task.md#task-classes--scale-the-steps-to-the-task).
References to the active plan, rulings or backlog in the process mean
the records for the selected context. Template work may change reusable
product skeletons when that is the task; its repair history still belongs
in the maintenance record. Existing historical exceptions grant no new
permission. The shared working rules remain in AGENTS.md and this
process directory.

## Offer cleanup when adopting a product

In product context, when `template_maintenance/` exists, read the product
README's **Template adoption** section, if present. An absent section
means no choice has been recorded. If no cleanup choice is recorded
for this repository identity, prepare the cleanup proposal below and
offer the choice in the first startup exchange after identifying the
remote:

> Context: product work. The cleanup proposal above removes inherited
> maintenance history while preserving needed tooling contracts and
> updating their references. Remove it as proposed, keep it, or defer?

Record the owner's answer, date and repository identity under **Template
adoption** in the product README. Create that section when recording the
first answer, outside the setup instructions, and preserve it when those
instructions are replaced. For removal, also retain the exact
approved plan (or a local link to it) and its pending/completed status,
so an interrupted cleanup can resume within the same approval. Record
only an answer actually given; silence leaves the choice pending.
A recorded keep or defer answer
suppresses further startup prompts unless the owner asks to revisit it
or the repository identity changes. A pending choice does not block
unrelated product work. If the folder is already absent, do not offer
its removal. Template-maintenance context never triggers this offer.

The hook reports the directory's presence even when README records keep
or defer. It does not parse that answer, make the offer, write a record
or remove anything. `check_adoption_record: true` means the agent must
consult the saved answer, not repeat a choice already made. The owner's
explicit context override still takes precedence over the hook's default.

Prepare the proposal before asking, so the owner can approve the actual
removal rather than an unspecified future change:

1. Inspect the inherited files and any local modifications. Inventory
   references in docs, source comments, tests and tooling, including
   contract names that omit the directory prefix.
2. Present the exact removal list, the contracts that must remain
   available locally, and the references that will change. Specify where
   needed contracts will live with the tooling, for example under
   `scripts/agent-contracts/` (create it during the approved cleanup if
   needed), preserving their clause identities and provenance. Historical
   evidence kept with a contract retains its original snapshot identity.
3. The owner's removal choice approves the presented plan. If that exact
   cleanup is already authorized, do not ask again. A changed removal
   scope needs a new ruling before the additional deletion. Keep
   hooks, sandbox tooling, skills, tests and assertions intact; do not
   remove protection or weaken tests to make cleanup pass. Test-file
   citation edits still follow the existing frozen-test rules.
4. Preserve the contracts and repair their references and relative links
   as planned, then remove the approved history. Run the
   [cleanup reference checker](#check-cleanup-references), review the
   preserved contracts, and run the retained tooling's relevant regression
   suites. Update the repository layout and **Template adoption** section
   with the result.
   If verification fails, fix it before calling cleanup complete.

The offer concerns inherited history, not the product's own plans,
decisions or owner edits. Do not simply delete the directory: retained
tooling and process pages currently cite its contracts. Commit and push
permissions remain governed by [the authorization table](commits.md#the-authorization-table).

## Check cleanup references

Run the reference-check command in
[AGENTS.md §Template tooling](../../AGENTS.md#template-tooling).

`--root` can name another checkout by path, but must name its actual Git
checkout root. The checker reads the current working tree: tracked and
untracked nonignored files, including hidden agent documentation. Deleted
sources are skipped. It does not scan `.git`, follow directory symlinks
or read symlink source files, and skips dependency/generated directories
listed in [C4](../../scripts/agent-contracts/bucket-template-context-tools.md#c4--check-a-working-tree-without-changing-it).
A referenced target must exist and resolve inside the checkout; a
directory target is allowed within that boundary.

The JSON output has `checked_files` and `issues`. Each issue gives its
source `path`, one-based `line`, `target` and `reason`. Exit codes are:

| Exit | Meaning |
|---|---|
| 0 | No issues found in the included files and supported reference forms. |
| 1 | A reference is broken or ambiguous. |
| 2 | Usage or inspection failed, such as an invalid root, Git failure or unreadable included text. |

The supported reference forms are deliberately bounded:

- **Markdown:** local inline links and images, plus reference-definition
  destinations, outside fenced code, inline code and HTML comments.
  Relative paths start at the document's directory; leading `/` starts at
  the checkout root. Markdown fragments are checked against heading slugs,
  including repeated-heading suffixes, and explicit HTML `id`/`name`
  anchors. The checker supports plain or angle-wrapped destinations,
  quoted titles, balanced or escaped parentheses and percent-encoded paths.
  It skips URLs and the intentional `<page>.md` and `<file>.md` skeleton
  placeholders. The exact scope is in
  [C5](../../scripts/agent-contracts/bucket-template-context-tools.md#c5--check-documented-local-markdown-references).
- **Source contracts:** leading comment or docstring headers in `.py`,
  `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.sh` and `.toml` files, for names
  beginning `bucket-template-` or `bucket-visual-baseline`. Explicit
  `template_maintenance/` and `scripts/agent-contracts/` paths start at the
  checkout root; `./` and `../` paths start at the source directory.
  A bare contract name must identify exactly one local Markdown file.
  The `.md` suffix is optional. Executable test fixture strings and historic
  `spec/contract.md` or `repair-contract.md` input labels are excluded.
  See [C6](../../scripts/agent-contracts/bucket-template-context-tools.md#c6--retain-locally-resolvable-source-contract-citations).

The checker makes no network requests, edits, deletions, commits or index
changes. It does not inspect the staged snapshot or all history. It is
not a universal Markdown parser: external URLs, raw HTML links, dynamic
links and other Markdown extensions remain outside its checks. Source
clause numbers and the meaning of retained contracts still need review.
A successful check is evidence about references, not authorization to
delete files or a guarantee that cleanup preserved behavior.

## Examples for checking the rule

| Situation | Expected result |
|---|---|
| Canonical origin over SSH or HTTPS | Announce template maintenance; no adoption cleanup offer. |
| Product origin and canonical template as `upstream` | Announce product work; offer cleanup if the folder exists and no answer is recorded. |
| Different origin, owner explicitly requests template maintenance | Announce the override; use maintenance records and do not offer product cleanup. |
| No origin or conflicting origin fetch identities | Report unresolved context; no inferred cleanup permission. |
| Product README records keep or defer for this identity | Continue product work without repeating the offer. |
| Product owner chooses the presented removal plan | Apply that plan without a second confirmation; verify before reporting completion. |
