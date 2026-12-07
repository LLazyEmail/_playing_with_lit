import {
  getTemplateManifestEntry,
  listTemplateManifest,
} from '../src/templates/template-manifest.js';
import type { TemplateManifestEntry } from '../src/templates/template-manifest.js';

/**
 * One descriptor per renderable id.
 *
 * `templateId` is the registered Lit template. Campaigns such as mysterium
 * reuse a template with a different payload. Adding a template is one entry
 * here — not a new file.
 */
export type RenderTarget = TemplateManifestEntry;

export function listTargets(): readonly RenderTarget[] {
  return listTemplateManifest();
}

export function getTarget(id: string): RenderTarget {
  return getTemplateManifestEntry(id);
}
