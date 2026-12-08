# Project roadmap

This roadmap focuses on making small template changes safe as the catalog grows.

## Phase 1 — Template manifest — implemented, pending CI verification

Create one manifest for registered templates and campaigns. It owns each renderable ID, its registered template ID, registration module, default output, and optional campaign payload. The registration entry point and CLI catalog consume it instead of maintaining parallel lists.

## Phase 2 — Template scaffold through `markup-generator`

Template scaffolding belongs to `markup-generator`, which owns directory
creation, UTF-8 writes, overwrite protection, and typed write errors. This
repository must provide only a declarative scaffold specification based on the
Zurb contract:

- Template ID and display name.
- Relative artifacts: composer, `types.ts`, `constants.ts`, renderer,
  registration module, one body section and its colocated test.
- Validator and sample-payload artifacts.
- One project-specific manifest entry and rendering-test fixture.

The required module integration is an official scaffold API that accepts the
artifact specification and returns the written paths (or a typed conflict).
Once that API is released, this repository will call it from a thin command
adapter; it will not import `node:fs`, implement `mkdir`/`writeFile`, or
duplicate overwrite handling. The existing `writeGeneratedEmail` API remains
the output path for rendered HTML, not a substitute for scaffolding source
files.

## Phase 3 — Fast verification — implemented, pending CI verification

`npm run verify:template -- --template <id>` validates a manifest target, runs
lint, runs that template's tests when present, and renders its default output.
`npm run preflight` remains the full CI-equivalent gate before merging.

## Phase 4 — Coverage audit — implemented, pending CI verification

The manifest coverage suite now verifies every template and campaign can resolve
its default payload, validate it, and render marker-free HTML. The remaining
coverage work is incremental: promote local validators to dedicated Zod
validators, add section tests where they are absent, and add full snapshots for
templates beyond the original three. `shirt5`'s final image blocks remain
blocked on recovering the truncated source HTML rather than guessing content.

## Phase 5 — Documentation and compatibility — implemented, pending CI verification

The README lists every manifest target and its default output. A documentation
test prevents new manifest entries from being omitted. Use
`npm run render:target -- --template <id>` as the canonical catalog command;
existing `render:<name>` aliases remain supported.

## Phase 6 — Change guardrails

Add a focused PR checklist: affected template/campaign, targeted verification result, validation/sample changes, and intentional rendered-output changes.
