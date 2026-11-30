# Documents — the map

Every document here owns one kind of fact (the table in
[process/documentation.md](process/documentation.md) says which). When two
documents seem to disagree, the two ladders in
[process/README.md §Who is right](process/README.md#who-is-right-when-sources-disagree)
decide: a descriptive page that disagrees with the code is fixed in the
same change; a ruling that disagrees with the code is a defect to
investigate, never a document to rewrite. Flow docs keep approved
requirements separate from generated evidence of the tested build;
tests derive their assertions from the requirements.

| Document | What it holds | Who writes it |
|---|---|---|
| [00-project-charter.md](00-project-charter.md) | the vision, the single success test, the first flow, the users | the owner, through the kickoff interview |
| [01-decision-log.md](01-decision-log.md) | registry of confirmed decisions; rationale and status live in each canonical record | the agent records, the owner confirms |
| [02-roadmap.md](02-roadmap.md) | the buckets in order, each with an outcome and a checkpoint | the agent proposes, the owner confirms |
| [03-backlog.md](03-backlog.md) | deferred items with no bucket yet | anyone, deliberately |
| [critical-paths.md](critical-paths.md) | the registry of flow docs; a flow not listed does not exist | the agent, with the bucket that adds the flow |
| [consequential-paths.md](consequential-paths.md) | the paths where the consequential task class is automatic; the CI gate reads it | the agent proposes, the owner confirms |
| [user-Q&A.md](user-Q&A.md) | plain-language answers for the people who run the product; not a source for agents | the agent, in the user's words |
| [vocabulary/](vocabulary/README.md) | the shared words; one line each, pages for concepts that need more | proposed at the end of the exchange that needed the word |
| [architecture/](architecture/README.md) | behavior-reference pages: how a mechanism works end to end | the bucket that builds the mechanism |
| [buckets/](buckets/README.md) | one plan per bucket; a folder when supplied drafts or separated analysis are kept beside it | the agent, confirmed by the owner before code |
| [decisions/](decisions/README.md) | canonical significant decision pages; compact records may remain in the log | agent records, owner confirms |
| [documentation/templates/](documentation/templates/README.md) | reusable Markdown for reasoning and its supporting records | authors insert and complete explicitly |
| [examples/traceability/](examples/traceability/README.md) | fictional linked example, isolated from product IDs | template maintainers |
| [obsidian.md](obsidian.md) | root-vault setup, core navigation and careful existing-vault adoption | template maintainers |
| [process/](process/README.md) | the procedures behind AGENTS.md | changed only with the owner's ruling |
