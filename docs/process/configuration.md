# Configuration — one file, one reader, many environments

> Written for a TypeScript workspace (`process.env`, a bundler, a
> schema library). The one-reader rule, the environment sections, boot
> validation and the browser whitelist transfer to any stack; the
> mechanics named here do not.

Every runtime value that differs between environments — a port, a
service address, a feature switch, the NAME of a secret — is declared
once, read once, typed once. Nothing else in the repository touches the
process environment. The gain is not tidiness: every value has one
declared type, one default and one owner, a rename is one edit, and a
missing value fails at boot instead of three requests later.

## The four parts

### 1. One package reads the environment

A `config` package (`packages/config`) is the only code that reads
`process.env` (or the platform's equivalent). It exports a frozen,
typed object; everything else imports `config.api.port`, never
`process.env.PORT`. A lint rule forbids `process.env` outside the
package, so the rule holds without review.

Secret resolution is part of this boundary: `getSecret(name)` lives in
the config package (or in a `secrets` module the config package owns
and is the only caller of), because resolving a secret name means
reading the environment. There is one reader, not two.

Bun- or Node-run code imports the package. Build-time tooling that runs
outside the workspace resolution (a test runner's config, a migration
tool's config, a bundler config) imports the package's source file
relatively; it still goes through the one reader.

### 2. One file, one section per environment

`config.yml` at the repository root holds one section per environment:

```yaml
local:
  api: { host: localhost, port: "${API_PORT:-3000}" }
  database: { url: "${DATABASE_URL:-postgres://app:app@localhost:5432/app}" }
  secrets: { sessionSigning: BETTER_AUTH_SECRET }   # NAMES, never values
e2e-storefront:
  api: { host: localhost, port: "${TEST_API_PORT}" }
  database: { url: "${TEST_DATABASE_URL}" }
  testRun: { id: "${TEST_RUN_ID}" }
  secrets: { sessionSigning: TEST_SESSION_SIGNING_SECRET }
ci: ...
staging: ...
prod:
  api: { host: "${API_HOST}", port: "${API_PORT}" }     # no defaults: must be set
  database: { url: "${DATABASE_URL}" }
```

- The section is chosen by **`APP_ENV`** (`local`, `e2e-<suite>`, `ci`,
  `staging`, `prod`). `NODE_ENV` stays what the tooling expects
  (`development` / `production`) and never selects configuration.
  An unknown or missing `APP_ENV` is an error, never a silent default
  to `local`.
- Values are written as **`${VAR:-default}`**: the environment variable
  wins, the default applies locally. A production value has no default,
  so a forgotten variable fails at boot.
- Each live test suite gets its own section. Its launcher allocates a
  disposable database and available ports per run and worker, then
  supplies `TEST_DATABASE_URL`, `TEST_API_PORT` and `TEST_RUN_ID`.
  Fixed per-suite defaults do not isolate concurrent runs.
- Test sections never fall back to local or production variables. The
  launcher builds the child environment from an allowlist, uses only
  test credentials, and replaces inherited test variables with its own
  allocation. Its environment reads go through the config package too.
  Before migrations, reset or seed, validate that the target matches
  this run's resource allocation and disposable-environment policy;
  a name prefix alone is insufficient. Refuse an unowned or shared
  target. Cleanup removes only resources allocated by this run.
- **Secret VALUES never appear.** The file names secrets; `getSecret(name)`
  (part of the config boundary, above) resolves a name — environment
  variable first, then a file outside the repository for local
  development — and never prints it. See [code.md §Secrets](code.md#secrets-and-configuration).

### 3. Validate at startup, report everything at once

A schema (zod or the stack's equivalent) describes the merged section:
types, ranges, required-ness. At boot the config package parses the
section against it and, on failure, exits with EVERY error listed, not
the first. The schema is also where the exported type comes from, so
the type and the validation cannot drift apart.

An error names the FIELD and the rule it broke, never the value: a
malformed `database.url` is reported as "database.url: not a URL", not
by echoing a string that carries a password.

### 4. The browser gets a whitelisted subset at runtime

Browsers never read the file. The public subset (API base path, feature
switches, the analytics key that is public anyway) is declared in an
explicit **whitelist** in the config package; a key reaches the browser
only by being named there.

Prefer serving it at runtime over injecting it at build time: the API
serves `/config.json` (or the server inlines the subset into the HTML
shell), so ONE frontend build runs in staging and production.

**The build-time exception.** Injecting at build time (a bundler
`define`) is allowed when the repository builds the frontend per
environment anyway, or when a value must be known before the first
request (a content-security policy, a public key baked into a worker).
The exception is recorded in the config package's README with the list
of build-time values, and those values are the only ones for which "a
rebuild is needed" is an accepted answer; any other value needing a
rebuild is a whitelist decision to revisit.

## Environments

| Environment | `APP_ENV` | Where | Secrets from |
|---|---|---|---|
| local development | `local` | the developer's machine; the local database via one command | files outside the repository |
| live test suites | `e2e-<suite>` | an isolated stack per run and worker | disposable test credentials supplied by the launcher |
| continuous integration | `ci` | the CI runner; services as job containers | the CI secret store, as environment variables |
| staging / preview | `staging` | the same image as production, smaller | the deployment's secret store |
| production | `prod` | the pinned image | the deployment's secret store |

The same container image runs in every environment from `ci` upward;
only `APP_ENV` and the secrets present differ. Outside the recorded
build-time exception, a value that needs a rebuild to change is a
whitelist decision to revisit, not a deployment step.

## Operational limits

When a paid dependency or expensive operation is introduced, its approved
contract defines limits and exhaustion behavior at the applicable operation,
tenant and service scopes. Declare configurable limits through this same
package: finite timeouts and total deadlines, retry attempts, concurrency and
work or spending budgets as applicable. State units, valid ranges and the
relationships between limits; reject missing, non-finite or inconsistent values
at startup without printing them. Production values still have no defaults.

The server enforces these limits where work is admitted and executed, including
shared allowance across concurrent requests and retries. A browser setting or
delayed billing alert is not that enforcement. Keep credentials private and
verification targets isolated through the existing rules above. Actual values
and their purpose belong in the owning README; the operational requirements
and scenarios live in
[operations.md](operations.md#limits-on-external-work-and-cost).

## Rules an agent follows

- Never write `process.env.X` outside the config package; never
  hard-code a host, port or URL in application code; never write a
  secret value anywhere, including tests and logs. The seed lint
  `seed/tooling/check-env-reads.mjs` fails any `process.env` or
  `import.meta.env` read outside the configured package, and the seed
  package `seed/packages/config` is that reader: `config.yml` with a
  section per environment, one-pass validation, secrets by name and the
  browser subset, ready to copy.
- Adding a value: declare it in the schema with its type and default,
  add it to every environment section that needs a non-default, and
  document it in the owning package's README (environment and secrets
  section) in the same change.
- Adding a browser-visible value: add it to the whitelist deliberately
  and say in the change why it is safe to be public.
- A configuration change that alters a documented command or port
  updates AGENTS.md's stack section in the same change.

## Checkpoint checklist

- [ ] `process.env` appears only in the config package (lint green).
- [ ] Every new value is in the schema, in the sections that need it, and in the owning README.
- [ ] No secret value in the repository, the logs or the tests; secrets referenced by name.
- [ ] Production values have no defaults; boot fails with the full error list when one is missing.
- [ ] Test runs cannot inherit local or production targets; resource ownership is checked before migrations, reset, seed or cleanup, including concurrent runs.
- [ ] Browser-visible values are whitelisted and justified.
- [ ] Applicable work limits have units, valid ranges and exhaustion behavior; startup refuses missing or invalid limits, and concurrent admission/retry checks prove server enforcement.
