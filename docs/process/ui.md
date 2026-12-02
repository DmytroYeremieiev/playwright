# UI — how screens are built so they can be changed

> Written for web front ends in TypeScript (HTML elements, a vendored
> component library, utility classes). The layers, the dependency rule
> and the enclosure rule transfer to a mobile app with "platform view"
> for "HTML element"; the examples do not.

Two goals decide everything on this page: each kind of change stays in
the layers responsible for it, and every layer has a natural place in
the testing pyramid ([testing.md](testing.md)). A theme change touches
layer 1, a component library swap layer 2, a screen redesign layers 3–4,
and a framework change layers 2–4 and 6. The tables below define these
boundaries and the allowed imports. The enclosure rule keeps visible
elements inside the design system and pattern components.

The page has two audiences. The **design system package** (the
repository's vendored component library and tokens) follows the rules
marked *library*; the **apps** that compose screens from it follow the
rules marked *app*. Rules without a mark apply to both.

## The layers

| # | Layer | Owns | May import outside its layer | Test level |
|---|---|---|---|---|
| 1 | **Tokens** | color, spacing, type, radius, motion — as semantic names (`surface`, `accent`, `danger`), never raw values (`blue-500`) | nothing | static: the theme's contrast and completeness checks |
| 2 | **Design system** *(library)* | the primitives — the smallest components, one per visible element: Button, Input, Select, Card, Dialog, Sheet, Table, Toast…; the ONLY place a UI library is imported | 1 | unit tests inside the package |
| 3 | **Pattern components** | domain-neutral compositions: FormField, PageHeader, EmptyState, DataTable, ConfirmDialog | 1–2 | component tests, by what the user sees |
| 4 | **Feature components** *(app)* | domain views: a bill card, an order list, a reservation form. Props in (a view model), events out (callbacks). No requests, no routing, no global state | 1–3, 5 (view-model types, and the named predicates it asks) | component tests, by what the user sees |
| 5 | **View models and domain logic** *(app)* | plain TypeScript with no framework import: API data → what the screen shows; derived values, predicates, state machines, formatting | the shared API types, i18n | **unit** — the largest layer |
| 6 | **Screens** *(app)* | thin containers: read the query layer and the router, build the view model, pass it down, map intents to mutations; own the loading, empty, error, not-permitted and offline states | 1–5, 7 | integration: the screen against a request stub generated from the contract, with the real router |
| 7 | **Data layer** *(app)* | the typed API client, the query cache, session and tenant context | the shared API types | integration against the real API on the isolated stack; contract tests |
| — | **Critical paths** | the journeys | everything | end-to-end walks and the visual gate per flow-doc state ([flows.md](flows.md)) |

Seven layers is a map, not seven directories per feature. In a small
app, layers 3 and 4 share a folder and layer 6 is the route file. The
rule that matters is the import direction, not the folder count.

### The dependency rule

Files in the same layer may import one another within a feature or
package: a pattern `DataTable` may import a pattern `EmptyState`.
Imports across feature or package boundaries use their public indexes;
sharing a layer does not grant access to another feature's or package's
internals.

The table is the authority for imports between layers: a file imports
from another layer only when its row lists it. The numbers identify
responsibilities, not a linear import order:
feature components may import view-model types and predicates, and
screens may import the data layer. A view model never imports a
component; a component never imports the data layer.
Where a sentence elsewhere on this page seems to allow more or less,
the table wins. Enforced by a lint rule on
imports that runs with the static checks, not by convention: the seed
lint `seed/tooling/check-boundaries.mjs`, whose `lint.config.json`
carries this table's layers for `apps/*/src` and the packages, or the
stack's equivalent (`dependency-cruiser`, `eslint-plugin-boundaries`). A
derived repository records its layer → path mapping in the lint
configuration and in the app's README.

### What each kind of change touches

| Change | Touches | Untouched, and its tests still hold |
|---|---|---|
| theme (colors, type scale, radius) | layer 1 | everything else — component tests assert text and roles, never classes |
| component library swap | layer 2, behind unchanged exports | layers 3–7 — possible only because no app file ever imported the library |
| screen redesign | layers 3–4 | view models, screens, data, their unit and integration tests |
| framework change | layers 2–4 and 6 rewritten against the same view-model types and tests | layers 1, 5, 7 as they are |

If a change of one kind forces edits in a layer the table says is
untouched, the boundary is wrong; fix the boundary in the same change.

## The enclosure rule *(app)*

No raw HTML element renders a visible section or control in an app.
Every visible region — page shell, section, card, list, table, dialog,
sheet, toast, empty state — and every control — button, link, input,
select, checkbox, switch, tab, menu item — is a layer-2 or layer-3
component, at minimum the design system's primitive for that element.

- Raw `div` and `span` are allowed only as layout glue, carrying layout
  classes only (flex, grid, gap, width, order). A color, border, radius,
  shadow or typography class on a raw element is a violation: appearance
  belongs to tokens inside layer 2.
- A component the app needs and the design system lacks is added to the
  design system package first (through its own add-and-normalize
  script), never written inline in the app.
- Enforced by a lint rule that forbids the raw control elements under
  `apps/*` and allows only the layout class list on raw elements. The
  design system package is exempt: it is where the raw elements live.

Why so strict: the rule is what makes the library-swap row of the table
true. One raw `<button className="rounded bg-blue-600">` in an app is a
second design system, and the swap now has to find every one of them.

## Plug-and-play components *(both)*

- A component's whole contract is its props, its callbacks and its
  children or slots. It reads no context except theme and i18n. Two
  implementations that satisfy the same props type are interchangeable;
  when a swap is anticipated, the props type is declared in its own file,
  apart from the implementation.
- Controlled by default: the parent owns the value. Internal state only
  for what no parent cares about (hover, a menu's open state).
- Every visible string goes through the UI-i18n layer; no copy in
  components. Page and element names come from the vocabulary.
- Domain rules stay out of rendering code: a condition that encodes a
  business rule is a named predicate in layer 5
  ([code.md](code.md#named-predicates-over-inline-conditions)), and the
  component only asks it.

## State *(app)*

- **Ownership is explicit.** Server-confirmed data lives in the query
  cache (layer 7); an editable draft lives in form state; interaction
  state (open, focused, hovered) lives in the component; everything
  else is derived and computed, never copied.
- **Every state is usable, and enumerated first.** Loading, empty,
  ready, pending, error, not-permitted and offline are listed per screen
  in the approved plan or flow doc before tests and implementation, and
  each renders something the user can act on or understand. An action
  that is not implemented is absent or disabled with the reason, never
  a button that does nothing. The list is the same list the flow doc
  shows, so the visual gate guards every state.
- **Failures have a recovery path.** A rejected change restores the
  displayed server value and keeps the draft. A failed read shows a
  retry that works. A mutation whose outcome is unknown (timeout, lost
  connection) is not retried on its own: the user sees the uncertainty
  and a way to check.
- **Async work stays consistent.** Duplicate submissions are guarded. A
  response that arrives after a newer selection cannot replace it. A
  response that arrives after the component is gone has no effect.
- **Reactivity and cleanup are deliberate.** Derived values are
  computed from state; effects exist only to synchronize something
  outside the framework (a listener, a timer, an observer, a
  subscription), and each is disposed with the scope that created it.
  A retry never creates a second subscription.

## Platform boundaries

- *(library)* Components accept data, state and callbacks through
  public props and signals. Requests, caches, routing and persistence
  stay with the app. Examples and playgrounds use explicit local
  simulators or injected services.
- *(app)* Screens compose components; data goes through layer 7; no
  request, cache or route change inside a component. Browser APIs are
  touched only in client-safe scopes; server rendering never reads DOM
  globals.

## Appearance, accessibility, language

- Themeable colors and typography use semantic tokens. Light and dark
  modes, enlarged fonts, long names, narrow windows and content in
  portals (dialogs, menus) stay readable with no clipped control.
- Guest-facing screens are designed for a phone first; staff screens for
  the device the staff actually hold (ruled per screen in the plan).
- Every control is reachable by keyboard in a sensible order, has an
  accessible name, and shows focus; contrast meets the token set's
  stated level; motion respects the reduced-motion preference.
- Design comes before code (the owner's decision on design review): the
  approved design determines UI details, including the screen's states.
  Before test writing or implementation, reconcile affected plan clauses
  and flow requirements with that design and record the design version
  and its approval source. If this changes an existing decision, obtain
  and record a superseding owner ruling through
  [decisions.md](decisions.md); design approval alone does not silently
  override the decision. Unresolved conflicts pause the affected work.

## Structure and performance

- One component, one responsibility; a file that renders and also
  decides is split along the layer line.
- Expensive work (large lists, heavy formatting, image processing) never
  blocks interaction; a performance claim comes with a measurement on
  representative data, recorded in the increment's evidence.

## Tests

The layer table's last column says where each test lives; the rules in
[testing.md](testing.md) say where expected values come from and who
writes them. UI-specific rules:

- Component tests assert what the user sees and does — text, roles,
  labels, focus — never classes, internals or the component tree.
- Expected states come from the plan and flow requirements reconciled
  with the approved design before tests and the component. Give the
  independent tester that reconciled specification; a component test
  that passes on its first run is reported, per
  [code.md](code.md#tests-prove-the-ruling-not-the-code).
- A changed interaction gets a regression test at its layer, and the
  failure transitions it touches (error, stale response, unmount) get
  theirs; the critical path it belongs to re-runs with the visual gate.
- Initial or changed visual baselines follow
  [approval and transfer](flows.md#baseline-approval-and-transfer): the
  owner approves exact candidate images, then the independent tester
  imports them as frozen fixtures before the comparison reruns.

## Evidence

Record the exact commands run, their outcomes and measured durations,
the applicable suites and any checks not run in the increment's
[verification record](task.md#verification-record). The presentation links
to that record and highlights checks not run with their reasons.
Lasting structural choices (a new layer boundary, a swapped library)
enter the decision log; what the build did that the plan didn't say
enters the Built section
([buckets.md](buckets.md#the-built-section)).

## Checkpoint checklist

- [ ] Every visible section and control is a design-system or pattern component; raw elements carry layout classes only (lint green).
- [ ] Imports follow the layer table; the boundary lint is green.
- [ ] The screen's states were approved before tests and implementation and each is usable; the flow doc shows the same list.
- [ ] The approved design's version and approval source are recorded; affected plan and flow requirements agree with it, and changed decisions have superseding owner rulings.
- [ ] State ownership is explicit; derived values are computed, not copied.
- [ ] Failures recover; uncertain mutations are not auto-retried; stale and post-unmount responses have no effect.
- [ ] Every effect's subscription, timer or listener is disposed with its scope.
- [ ] Tokens only for appearance; light and dark, enlarged fonts, narrow windows and portals verified.
- [ ] Keyboard, names, focus and contrast verified; strings through i18n.
- [ ] Tests at the right layers assert what the user sees; expected states predate the component.
- [ ] Commands, outcomes, durations and unrun checks recorded; structural choices in the decision log.
