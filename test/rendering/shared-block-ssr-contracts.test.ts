import { html, nothing, type TemplateResult } from 'lit';
import { describe, expect, it } from 'vitest';
import { renderEmailBody, renderEmailDocument } from '../../src/email-renderer/index.js';
import { CompositionError } from '../../src/errors/index.js';
import * as blocks from '../../src/templates/shared/blocks/index.js';
import * as cta from '../../src/templates/shared/blocks/cta-button.js';
import * as column from '../../src/templates/shared/blocks/footer-column.js';
import * as footer from '../../src/templates/shared/blocks/footer.js';
import * as logo from '../../src/templates/shared/blocks/logo.js';

// Accept both current output and output with empty Lit SSR markers removed.
function render(template: TemplateResult): string {
  return renderEmailBody(template).replaceAll('<?>', '');
}

function decode(value: string): string {
  const entities: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    '#39': "'",
  };
  return value.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => entities[name]);
}

function attributes(markup: string, tag: string): Record<string, string> {
  const opening = markup.match(new RegExp('<' + tag + '\\b([^>]*)>'));
  expect(opening, 'expected <' + tag + '> in ' + markup).not.toBeNull();
  const result: Record<string, string> = {};
  for (const match of (opening?.[1] ?? '').matchAll(/([a-z-]+)="([^"]*)"/g)) {
    result[match[1]] = decode(match[2]);
  }
  return result;
}

function texts(markup: string, tag: string): string[] {
  const pattern = new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'g');
  return [...markup.matchAll(pattern)].map((match) => decode(match[1]));
}

const base = {
  href: 'https://example.com/menu',
  label: 'See the menu',
  style: 'color:#ffffff;background-color:#000000;',
};

describe('shared email blocks: public exports', () => {
  it('re-exports the shared renderers and presenter registration functions', () => {
    expect(Object.keys(blocks).sort()).toEqual([
      'registerFooterPresenter',
      'registerLogoPresenter',
      'renderCtaButton',
      'renderFooterBlock',
      'renderFooterColumn',
      'renderLogoBlock',
    ]);
    expect(blocks.renderCtaButton).toBe(cta.renderCtaButton);
    expect(blocks.renderFooterColumn).toBe(column.renderFooterColumn);
    expect(blocks.registerFooterPresenter).toBe(footer.registerFooterPresenter);
    expect(blocks.renderFooterBlock).toBe(footer.renderFooterBlock);
    expect(blocks.registerLogoPresenter).toBe(logo.registerLogoPresenter);
    expect(blocks.renderLogoBlock).toBe(logo.renderLogoBlock);
  });
});

describe('shared call-to-action SSR contract', () => {
  it('uses the same-window target and an empty class by default', () => {
    const output = render(blocks.renderCtaButton(base));
    expect(attributes(output, 'a')).toEqual({
      class: '',
      href: base.href,
      style: base.style,
      target: '_self',
    });
    expect(texts(output, 'a')).toEqual([base.label]);
  });

  it.each(['_blank', '_self'] as const)('honors the explicit %s target', (target) => {
    const output = render(blocks.renderCtaButton({ ...base, target, className: 'button primary' }));
    expect(attributes(output, 'a')).toMatchObject({ target, class: 'button primary' });
  });

  it.each([
    'https://example.com/menu?week=2&source=email#recipes',
    'mailto:hello@example.com?subject=Menu&body=Hello',
  ])('preserves the destination %s', (href) => {
    expect(attributes(render(blocks.renderCtaButton({ ...base, href })), 'a').href).toBe(href);
  });

  it.each(['href', 'className', 'style'] as const)(
    'keeps an attempted extra attribute inside the %s value',
    (field) => {
      const value = 'x" onclick="alert(1)" data-extra="<img src=x>';
      const output = render(blocks.renderCtaButton({ ...base, [field]: value }));
      const attrs = attributes(output, 'a');

      expect(Object.keys(attrs).sort()).toEqual(['class', 'href', 'style', 'target']);
      expect(attrs[field === 'className' ? 'class' : field]).toBe(value);
      expect(output.match(/<[^>]+>/g)).toHaveLength(2);
    },
  );

  it.each([
    '<script>alert("x")<\/script>',
    'Salt & pepper',
    '&amp; &lt; &#39;',
    "Get Today's Menu",
  ])('renders label %s as literal text', (label) => {
    const output = render(blocks.renderCtaButton({ ...base, label }));
    expect(texts(output, 'a')).toEqual([label]);
    expect(output.match(/<[^>]+>/g)).toHaveLength(2);
  });

  it('preserves Unicode labels and supports empty values', () => {
    const label = 'Переглянути меню 🍲';
    expect(texts(render(blocks.renderCtaButton({ ...base, label })), 'a')).toEqual([label]);
    const empty = render(blocks.renderCtaButton({ ...base, label: '', className: '' }));
    expect(texts(empty, 'a')).toEqual(['']);
    expect(attributes(empty, 'a').class).toBe('');
  });
});

describe('shared footer column SSR contract', () => {
  const props = { className: 'footer-column', title: 'About us', description: 'Weekly recipes' };

  it('renders an email-safe table with the default width', () => {
    const output = render(blocks.renderFooterColumn(props));
    expect(attributes(output, 'table')).toEqual({
      class: 'table-full',
      align: 'left',
      border: '0',
      cellpadding: '0',
      cellspacing: '0',
      width: '31%',
    });
    expect(attributes(output, 'td')).toEqual({ valign: 'top', class: 'footer-column' });
    expect(texts(output, 'h3')).toEqual([props.title]);
    expect(texts(output, 'p')).toEqual([props.description]);
  });

  it.each(['50%', '200', ''])('honors an explicitly supplied width "%s"', (width) => {
    expect(attributes(render(blocks.renderFooterColumn({ ...props, width })), 'table').width).toBe(
      width,
    );
  });

  it('escapes every dynamic footer field without creating extra elements', () => {
    const value = '" </td><script>alert(1)<\/script><td class="x';
    const output = render(
      blocks.renderFooterColumn({
        className: value,
        width: value,
        title: value,
        description: value,
      }),
    );
    expect(attributes(output, 'table').width).toBe(value);
    expect(attributes(output, 'td')).toEqual({ valign: 'top', class: value });
    expect(texts(output, 'h3')).toEqual([value]);
    expect(texts(output, 'p')).toEqual([value]);
    expect(output).not.toContain('<script>');
    expect(output.match(/<\/?td(?:\s[^>]*)?>/g)).toHaveLength(2);
  });
});

describe('registered shared block SSR contracts', () => {
  it('renders the three Mailchimp footer columns in order', () => {
    const output = render(
      blocks.renderFooterBlock({
        variant: 'mailchimp',
        footerColumns: [
          { title: 'First', description: 'One & only' },
          { title: 'Second', description: '<Two>' },
          { title: 'Third', description: 'Three' },
        ],
      }),
    );
    expect(texts(output, 'h3')).toEqual(['First', 'Second', 'Third']);
    expect(texts(output, 'p')).toEqual(['One & only', '<Two>', 'Three']);
    for (const position of ['first', 'second', 'last']) {
      expect(output).toContain('class="footer-col-' + position + '"');
    }
  });

  it('renders each registered footer variant independently', () => {
    const hackernoon = blocks.renderFooterBlock({ variant: 'hackernoon', year: 2031 });
    const nomoretogo = blocks.renderFooterBlock({
      variant: 'nomoretogo',
      unsubscribeUrl: 'https://example.com/unsubscribe?user=1&lang=uk',
    });

    const first = render(hackernoon);
    const second = render(nomoretogo);
    expect(first).toContain('Copyright &#169; 2031');
    expect(first).not.toContain('example.com/unsubscribe');
    expect(second).toContain('href="https://example.com/unsubscribe?user=1&amp;lang=uk"');
    expect(second).not.toContain('2031 Hacker Noon');
    expect(render(hackernoon)).toBe(first);
  });

  it('escapes Mailchimp branding and preserves navigation order', () => {
    const output = render(
      blocks.renderLogoBlock({
        variant: 'mailchimp',
        brandName: 'Tea & <Coffee>',
        navLinks: [
          { label: 'One & two', url: 'https://example.com/?a=1&b=2' },
          { label: '<Three>', url: 'https://example.com/"three"' },
        ],
      }),
    );
    expect(output).toContain('Tea &amp; &lt;Coffee&gt;');
    const links = [...output.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map((match) => match[0]);
    expect(links.map((link) => [attributes(link, 'a').href, texts(link, 'a')[0]])).toEqual([
      ['https://example.com/?a=1&b=2', 'One & two'],
      ['https://example.com/"three"', '<Three>'],
    ]);
  });

  it.each(['footer', 'logo'] as const)(
    'reports a missing %s presenter with a stable error',
    (block) => {
      const invoke = () => {
        if (block === 'footer') {
          return blocks.renderFooterBlock({
            variant: 'unregistered',
          } as unknown as blocks.FooterBlockProps);
        }
        return blocks.renderLogoBlock({
          variant: 'unregistered',
        } as unknown as blocks.LogoBlockProps);
      };
      expect(invoke).toThrow(CompositionError);
      expect(invoke).toThrow(
        expect.objectContaining({
          code: 'BLOCK_PRESENTER_MISSING',
          layer: 'composition',
          details: { block, variant: 'unregistered' },
          retryable: false,
        }),
      );
    },
  );

  it('composes frozen props into a document without mutating or leaking state', () => {
    const firstProps = Object.freeze({ ...base, label: 'Перший' });
    const secondProps = Object.freeze({ ...base, label: 'Second' });
    const template = html`<div>
      ${[blocks.renderCtaButton(firstProps), nothing, blocks.renderCtaButton(secondProps)]}
    </div>`;
    const output = renderEmailDocument(template, { title: 'Weekly', styles: '' }).replaceAll(
      '<?>',
      '',
    );

    expect(texts(output, 'a')).toEqual(['Перший', 'Second']);
    expect(output).not.toMatch(/<!--\/?lit-(?:part|node)/);
    expect(firstProps).toEqual({ ...base, label: 'Перший' });
    expect(texts(render(blocks.renderCtaButton(secondProps)), 'a')).toEqual(['Second']);
  });
});
