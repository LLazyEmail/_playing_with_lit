# Project roadmap

This roadmap focuses on making small template changes safe as the catalog grows.

## Phase 1 — Template manifest — implemented, pending CI verification

Create one manifest for registered templates and campaigns. It owns each renderable ID, its registered template ID, registration module, default output, and optional campaign payload. The registration entry point and CLI catalog consume it instead of maintaining parallel lists.

## Phase 2 — Template scaffold — implemented, pending CI verification

Add a command that creates a template composer, sections, validator, sample payload, registration module, manifest entry, and baseline tests from the approved Zurb structure.

## Phase 3 — Fast verification

Provide a targeted verification command for one template, while retaining `npm run preflight` as the full CI-equivalent check before merging.

## Phase 4 — Coverage audit

Bring every registered template to the same baseline: validator, sample payload, section tests, rendering snapshot, reference record, and render target. Complete the remaining `shirt5` content first.

## Phase 5 — Documentation and compatibility

Generate or maintain the supported-template table from the manifest. Keep existing `render:<name>` aliases until consumers have moved to `npm run render -- --template <id>`.

## Phase 6 — Change guardrails

Add a focused PR checklist: affected template/campaign, targeted verification result, validation/sample changes, and intentional rendered-output changes.
