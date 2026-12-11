# _playing_with_lit

> Converting an HTML email template using **Lit** as a server-side template engine.

## What this does

This project demonstrates how to use [`lit`](https://lit.dev) and [`@lit-labs/ssr`](https://github.com/lit/lit/tree/main/packages/labs/ssr) to define an HTML email template as a set of composable tagged-template-literal functions and render it to a clean HTML string in Node.js – no browser required.

Platform layers added around the templates (tests, shared blocks, Zod validation, errors, optional minify, env asset hosts) are documented in **[PLATFORM.md](PLATFORM.md)**.

### Package boundaries (reduce duplication)

- **Generation / catalog / write**: use `@llazyemail/generate-template` (`createGenerator` + catalog of `render` functions). Do not grow local `BuildPipeline` or reimplement payload/write logic. See `src/generation/preferred-generator.ts` for the intended direction.
- **Part/slot runtime + email shell**: use `@llazyemail/template-runtime-display` (which depends on `@llazyemail/render-template`). Parts must return strings. Lit `TemplateResult`s stay behind the local adapter in `src/email-renderer/` (`renderEmailBody` + `stripLitMarkers`). Do not put Lit objects into runtime parts — that causes errors.
- Local Lit templates, validators, styles, and the thin Lit-to-string adapter remain here.

### Templates vs campaigns

A **template** is a composer under `src/templates/` (Hacker Noon, No More To-Go, Mailchimp, Zurb, Google Store, generic newsletter). Folder count is the template count.

A **campaign** is a data fixture + render script that reuses an existing template. Mysterium and `flat_file_7` are Hacker Noon *campaigns*, not extra templates. There is no `src/templates/mysterium/` folder on purpose.

| Target | Kind | Registered template | Default output |
|---|---|---|---|
| `hackernoon` | Template | `hackernoon` | `generated/hackernoon-email.html` |
| `mysterium` | Campaign | `hackernoon` | `generated/mysterium-email.html` |
| `flat-file-7` | Campaign | `hackernoon` | `generated/flat-file-7-email.html` |
| `nomoretogo` | Template | `nomoretogo` | `generated/nomoretogo-email.html` |
| `mailchimp` | Template | `mailchimp` | `generated/mailchimp-email.html` |
| `zurb` | Template | `zurb` | `generated/zurb-email.html` |
| `google` | Template | `google` | `generated/google-email.html` |
| `shirt1` | Template | `shirt1` | `generated/shirt1-email.html` |
| `shirt2` | Template | `shirt2` | `generated/shirt2-email.html` |
| `shirt3` | Template | `shirt3` | `generated/shirt3-email.html` |
| `shirt4` | Template | `shirt4` | `generated/shirt4-email.html` |
| `shirt5` | Template | `shirt5` | `generated/shirt5-email.html` |
| `lottie` | Template | `lottie` | `generated/lottie-email.html` |
| `claude` | Template | `claude` | `generated/claude-email.html` |
| `good-news` | Template | `good-news` | `generated/good-news-email.html` |

The canonical catalog command is `npm run render:target -- --template <id>`.
Existing `render:<name>` aliases remain available for compatibility.

Original HTML lives under [`reference/`](reference/). See that folder’s README.

### Key design decisions

| Concern | Approach |
|---|---|
| Template authoring | `html` tagged-template literals from `lit` |
| Server-side rendering | `@lit-labs/ssr` + `collectResultSync` |
| Hydration markers | Stripped from output (not needed for email) |
| `<head>` / `<title>` | Built as plain JS template string in the renderer (Lit SSR cannot process expressions inside raw-text elements like `<title>`) |
| Styling | Template-specific style constants, injected into each renderer's `<style>` block |
| Tests | Vitest unit tests per section + SHA-256 snapshots of assembled templates |
| Shared blocks | Typed footer/logo/CTA contracts; template HTML stays in presenters |
| Runtime validation | Zod schemas at composers and guarded render helpers |
| Errors | `AppError` hierarchy with stable codes and layers |
| Minify | Optional (`EMAIL_MINIFY=1` / `*:minify` scripts); debug output stays readable |
| Asset hosts | `getAssetBaseUrl()` + `EMAIL_ENV` / `EMAIL_ASSET_BASE_*` |

## Gallery data (`gallery-data` branch)

Every push to `main` renders all templates in the manifest (`src/templates/template-manifest.ts`) and publishes the HTML plus a `manifest.json` to the **`gallery-data`** branch. The template gallery ([LLazyEmail/free-email-templates-to-try](https://github.com/LLazyEmail/free-email-templates-to-try)) reads from there.

- Workflow: `.github/workflows/publish-gallery-data.yml`. It uses `GITHUB_TOKEN` with `contents: write` for the publish job only; it creates no tags or releases and never pushes to `main`.
- Pull requests run the same render as a dry run and upload it as the `gallery-data` artifact, without publishing.
- Run it locally: `npm run build && node dist/scripts/render-gallery.js generated/gallery`.
- `manifest.json` fields: `id`, `templateId`, `title`, `file`, `sizeBytes` per template. It has no timestamp, so unchanged templates produce no new commit.
- Raw URLs: `https://raw.githubusercontent.com/LLazyEmail/_playing_with_lit/gallery-data/manifest.json` and `.../gallery-data/<id>.html`.

## Getting started

```bash
npm install
npm test                   # Vitest unit + snapshot tests
npm run render             # builds TypeScript then renders the legacy example set to dist/
npm run render:target -- --template zurb # render any catalog target
npm run render:hackernoon  # Hacker Noon DevOps issue, readable debug HTML
npm run render:mysterium   # Hacker Noon campaign (VPN issue)
npm run render:flat-file-7 # Hacker Noon campaign (test automation issue)
npm run render:template    # No More To-Go, readable debug HTML
npm run render:mailchimp   # Mailchimp-style, readable debug HTML
npm run render:google      # Google Store shipment confirmation
npm run render:hackernoon:minify   # production / CI
npm run render:mysterium:minify
npm run render:flat-file-7:minify
npm run render:template:minify
npm run render:mailchimp:minify
```

For a fast, template-focused check during development:

```bash
npm run verify:template -- --template hackernoon
```

It validates the target ID, runs lint, runs that template's colocated tests when
present, and renders its default output. Use `npm run preflight` before merging
to run the full CI-equivalent suite.

### Code quality

```bash
npm run lint
npm run lint:fix
npm run format
npm run format:check
```

### Rendered output locations

| Command | Output file | What it is |
|---|---|---|
| `npm run render` | `dist/rendered-email.html` | Generic newsletter template |
| `npm run render` | `dist/rendered-hackernoon.html` | Hacker Noon template |
| `npm run render` | `dist/rendered-nomoretogo.html` | No More To-Go template |
| `npm run render:hackernoon` | `generated/hackernoon-email.html` | Hacker Noon template (DevOps fixture) |
| `npm run render:mysterium` | `generated/mysterium-email.html` | Hacker Noon campaign |
| `npm run render:flat-file-7` | `generated/flat-file-7-email.html` | Hacker Noon campaign |
| `npm run render:template` | `generated/nomoretogo-email.html` | No More To-Go template |
| `npm run render:mailchimp` | `generated/mailchimp-email.html` | Mailchimp template |
| `npm run render:google` | `generated/google-email.html` | Google Store shipment confirmation |

> **CI:** `.github/workflows/render-email-template.yml` builds, lints, tests, then renders Hacker Noon and No More To-Go **minified**. Snapshot tests use readable HTML so digests stay stable.

The rest of this README (template data shapes, Lit SSR walkthrough, design rules) is unchanged. See **[PLATFORM.md](PLATFORM.md)** for Phase 1–6 details.
