import './claude/claude.register.js';
import './good-news/goodNews.register.js';
import './google/google.register.js';
import './hackernoon/hackernoon.register.js';
import './lottie/lottie.register.js';
import './mailchimp/mailchimp.register.js';
import './nomoretogo/nomoretogo.register.js';
import './shirt1/shirt1.register.js';
import './shirt2/shirt2.register.js';
import './shirt3/shirt3.register.js';
import './shirt4/shirt4.register.js';
import './shirt5/shirt5.register.js';
import './zurb/zurb.register.js';
import { flatFile7Data } from '../../scripts/samples/hackernoon/flat-file-7-data.js';
import { mysteriumData } from '../../scripts/samples/hackernoon/mysterium-data.js';

export interface TemplateManifestEntry {
  readonly id: string;
  readonly templateId: string;
  readonly registrationModule: string;
  readonly defaultOutput: string;
  readonly loadPayload?: () => unknown | Promise<unknown>;
}

/**
 * The single inventory of renderable templates and campaigns.
 *
 * Imports above register each template as a deliberate side effect. Campaigns
 * reuse a registered template and override only the default payload.
 */
export const TEMPLATE_MANIFEST: readonly TemplateManifestEntry[] = [
  { id: 'hackernoon', templateId: 'hackernoon', registrationModule: 'hackernoon/hackernoon.register', defaultOutput: 'generated/hackernoon-email.html' },
  { id: 'nomoretogo', templateId: 'nomoretogo', registrationModule: 'nomoretogo/nomoretogo.register', defaultOutput: 'generated/nomoretogo-email.html' },
  { id: 'mailchimp', templateId: 'mailchimp', registrationModule: 'mailchimp/mailchimp.register', defaultOutput: 'generated/mailchimp-email.html' },
  { id: 'zurb', templateId: 'zurb', registrationModule: 'zurb/zurb.register', defaultOutput: 'generated/zurb-email.html' },
  { id: 'google', templateId: 'google', registrationModule: 'google/google.register', defaultOutput: 'generated/google-email.html' },
  { id: 'shirt1', templateId: 'shirt1', registrationModule: 'shirt1/shirt1.register', defaultOutput: 'generated/shirt1-email.html' },
  { id: 'shirt2', templateId: 'shirt2', registrationModule: 'shirt2/shirt2.register', defaultOutput: 'generated/shirt2-email.html' },
  { id: 'shirt3', templateId: 'shirt3', registrationModule: 'shirt3/shirt3.register', defaultOutput: 'generated/shirt3-email.html' },
  { id: 'shirt4', templateId: 'shirt4', registrationModule: 'shirt4/shirt4.register', defaultOutput: 'generated/shirt4-email.html' },
  { id: 'shirt5', templateId: 'shirt5', registrationModule: 'shirt5/shirt5.register', defaultOutput: 'generated/shirt5-email.html' },
  { id: 'lottie', templateId: 'lottie', registrationModule: 'lottie/lottie.register', defaultOutput: 'generated/lottie-email.html' },
  { id: 'claude', templateId: 'claude', registrationModule: 'claude/claude.register', defaultOutput: 'generated/claude-email.html' },
  { id: 'good-news', templateId: 'good-news', registrationModule: 'good-news/goodNews.register', defaultOutput: 'generated/good-news-email.html' },
  { id: 'mysterium', templateId: 'hackernoon', registrationModule: 'hackernoon/hackernoon.register', defaultOutput: 'generated/mysterium-email.html', loadPayload: () => mysteriumData },
  { id: 'flat-file-7', templateId: 'hackernoon', registrationModule: 'hackernoon/hackernoon.register', defaultOutput: 'generated/flat-file-7-email.html', loadPayload: () => flatFile7Data },
];

const manifestById = new Map(TEMPLATE_MANIFEST.map((entry) => [entry.id, entry]));

export function listTemplateManifest(): readonly TemplateManifestEntry[] {
  return TEMPLATE_MANIFEST;
}

export function getTemplateManifestEntry(id: string): TemplateManifestEntry {
  const entry = manifestById.get(id);
  if (!entry) {
    const known = TEMPLATE_MANIFEST.map((item) => item.id).join(', ');
    throw new Error(`Unknown render target "${id}". Known: ${known}`);
  }
  return entry;
}
