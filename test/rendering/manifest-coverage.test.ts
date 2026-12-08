import { describe, expect, it } from 'vitest';

import { listTargets } from '../../scripts/catalog.js';
import { defaultPayloadResolver } from '../../scripts/payloads.js';
import { getTemplate } from '../../src/rendering/template-registry.js';

/**
 * Every manifest entry must be independently renderable with its default
 * payload. This catches incomplete registrations, stale campaign fixtures,
 * invalid sample data, and renderers that leak Lit hydration comments.
 */
describe('template manifest coverage', () => {
  for (const target of listTargets()) {
    it(`${target.id} validates and renders its default payload`, async () => {
      const payload = await defaultPayloadResolver.resolve({ target });
      const template = getTemplate(target.templateId);
      const data = template.validator.parse(payload);
      const html = template.renderer.render(data);

      expect(html).not.toHaveLength(0);
      expect(html).toContain('<html');
      expect(html).not.toMatch(/<!--lit-(?:part|node)/);
    });
  }
});
