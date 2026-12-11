import '@lit-labs/ssr/lib/install-global-dom-shim.js';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { runViaGenerator } from '../src/generation/preferred-generator.js';
import { listTargets } from './catalog.js';
import { defaultPayloadResolver } from './payloads.js';

/**
 * Renders every manifest target into one folder and writes manifest.json, the
 * input of the template gallery (LLazyEmail/free-email-templates-to-try).
 *
 *   node dist/scripts/render-gallery.js [outDir]   (default: generated/gallery)
 *
 * manifest.json has no timestamp on purpose, so re-running on unchanged
 * templates produces identical files and the publish workflow commits nothing.
 */

interface GalleryEntry {
  readonly id: string;
  readonly templateId: string;
  readonly title: string;
  readonly file: string;
  readonly sizeBytes: number;
}

const titleOf = (id: string): string =>
  id
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');

async function main(): Promise<void> {
  const outDir = path.resolve(process.argv[2] ?? 'generated/gallery');
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const templates: GalleryEntry[] = [];
  const failures: string[] = [];

  for (const target of listTargets()) {
    try {
      const payload = await defaultPayloadResolver.resolve({ target });
      const file = `${target.id}.html`;
      const html = await runViaGenerator({
        templateId: target.templateId,
        payload,
        out: path.join(outDir, file),
      });
      if (!html) throw new Error('empty HTML');
      const { size } = await stat(path.join(outDir, file));
      templates.push({
        id: target.id,
        templateId: target.templateId,
        title: titleOf(target.id),
        file,
        sizeBytes: size,
      });
      console.log(`[${target.id}] ${size} bytes`);
    } catch (error) {
      failures.push(`${target.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const manifest = { schemaVersion: 1, source: 'LLazyEmail/_playing_with_lit', templates };
  await writeFile(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`manifest.json: ${templates.length} templates -> ${outDir}`);

  if (failures.length > 0) {
    for (const failure of failures) console.error(`render failed: ${failure}`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
