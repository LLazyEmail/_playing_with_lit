import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { listTargets } from '../../scripts/catalog.js';

const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');

describe('README template catalog', () => {
  it('documents every render target from the manifest', () => {
    for (const target of listTargets()) {
      expect(readme).toContain(`| \`${target.id}\` |`);
    }
  });
});
