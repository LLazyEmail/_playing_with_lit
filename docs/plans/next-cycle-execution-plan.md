# Next-cycle execution plan

Snapshot: 2026-12-29, `main` at `5dfc5a7`. This is a proposal for Arthur to approve once;
each item below is then executed as its own draft PR.

## 1. Current state snapshot

- **Default branch:** `main` in `LLazyEmail/_playing_with_lit`. The project renders HTML emails
  with Lit and `@lit-labs/ssr` in Node. `src/templates/template-manifest.ts` lists 15 render
  targets: 13 templates plus the `mysterium` and `flat-file-7` campaigns of `hackernoon`.
- **Dependencies:** `package.json` declares `@llazyemail/generate-template` `^1.5.0` and
  `@llazyemail/template-runtime-display` `^0.9.1`; `package-lock.json` resolves them to 1.9.0
  and 0.9.1 respectively.
- **CI workflows:**
  - `.github/workflows/ci.yml` runs Build & typecheck, Lint, and Unit & snapshot tests on
    Node 26.13.0, each starting with `npm ci`. It runs on pushes to `main`, pull requests, and
    manual dispatch.
  - `.github/workflows/render-email-action.yml` renders all 15 targets through
    `LLazyEmail/email-template-workflows@v3`, uploads artifacts, and sets a 102 KB size limit.
    It uses the same triggers.
  - `.github/workflows/ai-code-review.yml` runs on opened and synchronized pull requests and
    skips the review successfully if `XAI_API_KEY` is not configured.
  - `renovate.json` groups non-major npm and GitHub Actions updates and enables weekly lock-file
    maintenance.
- **Auto-rebase:** not installed. No workflow on `main` calls
  `LLazyEmail/pr-rebase/.github/workflows/reusable-auto-rebase.yml`, the shared auto-rebase
  workflow that LLazyEmail repositories standardize on. As a result, #199 and #219 are 10 commits
  behind `main`.
- **Health:** both CI and Render email action succeeded on the current `main` commit.
  Locally on Node 24.24.0, `npm run preflight` passed: `npm ci`, lint, build, and 184 tests in
  70 test files. All 15 targets rendered successfully, as did the legacy `npm run render` output.
  `npm run verify:template -- --template nomoretogo` also passed.
- **Formatting:** `npm run format:check` reports existing Prettier differences in 258 files.
  Neither CI nor `scripts/check-ci.sh` runs the formatting check.
- **Minification:** the eight `:minify` scripts in `package.json` have the form
  `EMAIL_MINIFY=1 npm run build && node dist/scripts/render.js ...`. The variable applies only to
  the build, so `npm run render:nomoretogo:minify` wrote output identical to the unminified
  render. Running the render CLI with `EMAIL_MINIFY=1` directly succeeded for 12 targets and
  failed with `HTML minification failed` for `nomoretogo`, `mailchimp`, and `shirt5`
  (`html-minifier-terser` parse errors). No workflow runs a minified render.
- **Branches:** the only remote branches without an open PR, besides `main`, are
  `chore/bump-markup-generator-4.1.0` and `ci/bump-etw-v2.5.0`. Both belong to merged PRs
  (#207 and #205) and have no commits ahead of `main`.

## 2. Open PR merge order and overlap audit

Seven PRs are open. Every one is `MERGEABLE` against `main`.

| PR                                                               | Change                                                                                    | State | CI                                                  | Mergeability             | Behind `main` |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----- | --------------------------------------------------- | ------------------------ | ------------- |
| [#216](https://github.com/LLazyEmail/_playing_with_lit/pull/216) | Renovate: CI Node 26.13.0 → 26.15.1, Python 3.15.2 → 3.15.3                               | Ready | 19 passed                                           | `MERGEABLE` / `CLEAN`    | 0             |
| [#199](https://github.com/LLazyEmail/_playing_with_lit/pull/199) | good-news uses the `template-runtime-display` document shell; bumps that package to 1.2.1 | Ready | 19 passed (2026-11-04)                              | `MERGEABLE` / `CLEAN`    | 10            |
| [#219](https://github.com/LLazyEmail/_playing_with_lit/pull/219) | Requires `generate-template` `^1.9.0`; documents package versions                         | Draft | 19 passed (2026-12-11)                              | `MERGEABLE` / `CLEAN`    | 10            |
| [#220](https://github.com/LLazyEmail/_playing_with_lit/pull/220) | Publishes rendered emails and `manifest.json` to `gallery-data`                           | Draft | 20 passed; publish job skipped, as intended for PRs | `MERGEABLE` / `CLEAN`    | 0             |
| [#222](https://github.com/LLazyEmail/_playing_with_lit/pull/222) | Renovate: `html-minifier-terser` 7 → 8                                                    | Ready | 19 passed                                           | `MERGEABLE` / `CLEAN`    | 0             |
| [#215](https://github.com/LLazyEmail/_playing_with_lit/pull/215) | Renovate: non-major npm group, including TypeScript 7.0.2 → 7.1.2                         | Ready | 19 passed                                           | `MERGEABLE` / `CLEAN`    | 0             |
| [#214](https://github.com/LLazyEmail/_playing_with_lit/pull/214) | Renovate: `@types/node` 24 → 26                                                           | Ready | 6 failed, 14 passed                                 | `MERGEABLE` / `UNSTABLE` | 0             |

#214 changes only `package.json`. `npm ci` fails because the lock file still has
`@types/node@24.19.2`, and its `renovate/artifacts` status reports an artifact file update
failure. Do not merge it as it stands.

### File overlaps

| File                                           | Open PRs                     |
| ---------------------------------------------- | ---------------------------- |
| `package.json`                                 | #222, #219, #215, #214, #199 |
| `package-lock.json`                            | #222, #219, #215, #199       |
| `README.md`                                    | #220, #219                   |
| `src/templates/good-news/goodNews.renderer.ts` | #219, #199                   |

#216 shares no files with any other open PR. #219 is built on #199's branch and says
"Merge after #199"; its own changes beyond #199 are limited to `README.md`, `package.json`, and
`package-lock.json`. The README additions in #219 and #220 merge cleanly.

Local `git merge-tree` checks of every pair found conflicts in `package.json` and
`package-lock.json` between #215 and each of #222, #219, and #199. #214 conflicts in
`package.json` with each of #222, #219, #215, and #199. All other pairs merge without conflicts.
This plan adds only `docs/plans/next-cycle-execution-plan.md`, which no open PR touches.

### Recommended merge order

**#216 → #199 → #219 → #220 → #222 → #215 → #214 (only after repair).**

1. **#216**: independent CI runtime update.
2. **#199**, then **#219**: update both stale branches from `main` first and wait for fresh CI.
   Mark #219 ready before merging. Together they close issue #218.
3. **#220**: mark ready and merge; this closes #217. Watch the first publish run on `main`,
   which creates the `gallery-data` branch.
4. **#222**: merge only after checking minified rendering with version 8 (see Milestone 2).
5. **#215**: ask Renovate to rebase (`@renovate rebase`), keeping every earlier dependency
   change, and wait for CI. Update the "TypeScript is 7.0.x" note in `AGENTS.md` afterwards.
6. **#214**: defer. If still wanted, have Renovate retry it after #215 and merge only with a
   consistent lock file. Otherwise close it.

A local sequential simulation merged #216, #220, #199, #219, and #222 cleanly before #215
conflicted. Renovate branches should be updated by Renovate; other stale branches should take
`main` through a merge, without force-pushing.

## 3. Next-cycle execution milestones

Each milestone item is a separate PR. Items that list the same files are sequential; mark the
later PR "Merge after" the earlier one. Run `npm run preflight` before pushing each PR.

### Milestone 1 — Clear the open queue

1. Merge this plan, which is independent of all open PRs.
2. Follow the merge order in section 2. Do not open new PRs that edit the files listed above
   until the corresponding open PRs have landed or been closed.
3. Triage the 41 open issues without closing anything automatically. Candidates for closure
   after confirmation:
   - #182 and #146: `scripts/render.ts` already calls `runViaGenerator` in
     `src/generation/preferred-generator.ts`, which uses `createGenerator` from
     `@llazyemail/generate-template`.
   - #180: describes `LLazyEmail/email-template-workflows@v1`; the render workflow now uses v3.
   - #168: a comment on the issue says the shirt4 styles already moved to
     `src/rendering/email-styles/ometria.styles.ts`.
   - #86: refers to `.github/workflows/render-email-template.yml`, which is not on `main`;
     current CI uses `npm ci`.
   - #126: `src/core/ManifestGenerator/ManifestGenerator.ts` now builds a name-only manifest.
   - Keep #73 open for review: both Hacker Noon campaigns exist, but a comment on the issue
     flagged hardcoded article and sponsor content.
   - Leave the Renovate Dependency Dashboard (#4) to Renovate.

### Milestone 2 — Rendering and gallery pipeline

The cross-repository roadmap is
[LLazyEmail/free-email-templates-to-try#17](https://github.com/LLazyEmail/free-email-templates-to-try/issues/17).
It makes `free-email-templates-to-try` the gallery and `nomoretogo_email_template` a test
fixture for the generator.

1. **Gallery contract tests** (after #220). Add `test/scripts/render-gallery.test.ts` covering
   the `manifest.json` written by `scripts/render-gallery.ts`: one entry per target in
   `TEMPLATE_MANIFEST`, existing HTML files, correct `sizeBytes`, and identical output on a
   second run. Export a testable function from the script if needed.
2. **Gallery source paths** (after item 1). Issue #217 asked for a source path in the manifest;
   #220 writes `id`, `templateId`, `title`, `file`, and `sizeBytes`. Add an optional
   `sourcePath` derived from `registrationModule` in `src/templates/template-manifest.ts`,
   keeping the existing fields so current consumers still work.
3. **Connect the gallery** (after the first successful `gallery-data` publish). In
   `LLazyEmail/free-email-templates-to-try`, merge #18, #20, and #21, then
   [#22](https://github.com/LLazyEmail/free-email-templates-to-try/pull/22), all currently open
   drafts. #22 reads the public `gallery-data` branch without a token. Verify that Hacker Noon,
   No More To-Go, and at least one more email appear with sizes and source links.
4. **Gallery refresh** (after item 3). #22 notes that the gallery rebuilds only on a push to
   `free-email-templates-to-try`. Open one PR in that repository adding a scheduled rebuild, so
   this repository does not need another cross-repository token.
5. **No More To-Go fixture test.** Add `test/rendering/nomoretogo-fixture.test.ts` that renders
   `nomoretogo` through `runViaGenerator` and checks validation, image URLs under
   `LLazyEmail/nomoretogo_email_template/main/data/images/` (used by
   `scripts/samples/nomoretogo/nomoretogo-data.ts` and `src/config/catalog.ts`), and the 102 KB
   limit. Use local fixtures only; do not fetch from the network in unit tests.
6. **No More To-Go document shell** (after #199). Move
   `src/templates/nomoretogo/nomoretogo.renderer.ts`, which still builds its own document
   wrapper, to `document()` from `@llazyemail/template-runtime-display`, following the
   good-news change in #199. Update its snapshot only if the rendered markup intentionally
   changes. Migrate any other templates in separate one-template PRs.
7. **Minifier fixes.** Fix the parse errors in `src/pipeline/minify-html.ts` or in the affected
   templates, and add regression tests to `src/pipeline/minify-html.test.ts` for `nomoretogo`,
   `mailchimp`, and `shirt5`. Leave `shirt5` content itself unchanged if the error comes from
   the truncated source HTML noted in `ROADMAP.md`, and report that instead of guessing content.
8. **Minify scripts** (after items 6 and 7 and after #222 and #215, because it edits
   `package.json`). Make all eight `:minify` scripts pass `EMAIL_MINIFY=1` to the render
   command, and add a minified `nomoretogo` check to CI in the same PR.
9. **Refresh `generate-template`** (after #219, #222, #215, and item 8). #219 explicitly leaves
   the locked version at 1.9.0; #218 recorded 1.9.1 as current at the time. Check the versions
   available then, and update with `npm install` in a dependency-only PR, keeping snapshots
   unchanged.

### Milestone 3 — CI, auto-rebase, and agent documentation

1. **Auto-rebase.** Add `.github/workflows/auto-rebase-prs.yml` calling
   `LLazyEmail/pr-rebase/.github/workflows/reusable-auto-rebase.yml`, pinning the commit SHA if
   repository rules require it. Leave `rebase-conflicts` and `squash` at their default
   (`false`) so updates do not force-push. This file is not touched by any open PR.
2. **Agent guide.** Update `AGENTS.md` only:
   - Note that `unfinished-google-template/readme.md` is listed there but that directory is not
     tracked on `main`.
   - Document the current workflows and the new auto-rebase workflow.
   - After #215, update the TypeScript version note (7.0.x → 7.1.x).
   - Keep existing content and annotate outdated parts.
3. **README accuracy** (after #219 and #220). The CI note at the end of `README.md` names
   `.github/workflows/render-email-template.yml` and says it renders Hacker Noon and No More
   To-Go minified. Add a correction describing `ci.yml` and `render-email-action.yml`, keeping
   the existing text annotated as legacy. This addresses part of #95.
4. **Reference documentation.** `reference/README.md` points the `flatfile` and `mysterium`
   samples to `src/scripts/hackernoon/`; the files are in `scripts/samples/hackernoon/`.
   Annotate that file in a separate PR.
5. **Roadmap status.** `ROADMAP.md` marks Phases 1, 3, 4, and 5 as "implemented, pending CI
   verification". Update those statuses in a separate PR after confirming the corresponding
   tests pass in CI.
6. **PR checklist.** Add `.github/pull_request_template.md` for Phase 6 of `ROADMAP.md`:
   affected template or campaign, targeted verification result, validation or sample changes,
   and intentional rendered-output changes.
7. **Formatting.** If desired, format one directory per PR and only then decide whether to add
   `npm run format:check` to `ci.yml`. Do not combine this with rendering changes.

Items 3.1, 3.2, 3.4, 3.5, and 3.6 touch different files and can proceed in parallel, except that
3.2 should follow 3.1 if it documents auto-rebase.

## 4. Open decisions for Arthur

1. Merge the open PRs in the order **#216 → #199 → #219 → #220 → #222 → #215**, marking drafts
   #219 and #220 ready when their turn comes?
2. Defer #214 (`@types/node` 26) until the rest of the queue is merged, and close it if Renovate
   still cannot produce a consistent lock file?
3. Add auto-rebase through `LLazyEmail/pr-rebase/.github/workflows/reusable-auto-rebase.yml`
   now, with force-pushing left disabled?
4. Fix the minification scripts and the three failing minified renders, and hold #222 until
   minified output has been checked with `html-minifier-terser` 8?
5. Proceed with the gallery and No More To-Go integration in Milestone 2, including the optional
   `sourcePath` field in the gallery manifest?
