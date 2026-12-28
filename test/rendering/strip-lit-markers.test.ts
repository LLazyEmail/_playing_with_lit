import { describe, expect, it } from 'vitest';
import { stripLitMarkers } from '../../src/email-renderer/render-email-document.js';

describe('stripLitMarkers', () => {
  it('removes every empty Lit SSR marker', () => {
    expect(stripLitMarkers('<?><p>Hello<?></p><?>World<?>')).toBe('<p>Hello</p>World');
    expect(stripLitMarkers('<p><?><?></p>')).toBe('<p></p>');
    expect(stripLitMarkers('')).toBe('');
  });

  it('continues to remove Lit SSR hydration comments', () => {
    expect(
      stripLitMarkers('<p><!--lit-part abc-->Hello<!--lit-node 1--><?><!--/lit-part--></p>'),
    ).toBe('<p>Hello</p>');
  });

  it('preserves normal HTML, comments, and processing instructions', () => {
    const html = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<?xml-stylesheet type="text/css" href="email.css"?>',
      '<?html-processing instruction?>',
      '<!DOCTYPE html>',
      '<!-- Keep this comment -->',
      '<!--[if mso]><p>Outlook</p><![endif]-->',
      '<p class="question" title="Why?">Is this preserved? &lt;?&gt;</p>',
      '<!-- lit -->',
    ].join('\n');
    expect(stripLitMarkers(html)).toBe(html);
    expect(stripLitMarkers(html + '<?>')).toBe(html);
  });
});
