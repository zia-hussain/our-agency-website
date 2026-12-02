import { trackFormSubmit } from '../utils/analytics';
import { getFirstTouch } from '../utils/attribution';

export interface LeadData {
  name?: string;
  email: string;
  company?: string;
  phone?: string;
  message?: string;
  source: string;
  leadType?: 'general' | 'contact' | 'lead_magnet' | 'roi_calculator' | 'newsletter' | 'audit';
  magnetName?: string;
  pageUrl?: string;
  userAgent?: string;
  referrer?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface LeadResponse {
  success: boolean;
  error?: string;
  destination: 'server' | 'failed';
  stored?: boolean;
  airtableSynced?: boolean;
  marketingSubscribed?: boolean;
  notificationSent?: boolean;
  userEmailSent?: boolean;
}

const getAttribution = () => {
  if (typeof window === 'undefined') return {};

  // Current-page UTMs win; first-touch (captured on the session's landing
  // page) fills whatever the current URL no longer carries.
  const params = new URLSearchParams(window.location.search);
  const first = getFirstTouch();
  return {
    utmSource: params.get('utm_source') || first.utmSource || undefined,
    utmMedium: params.get('utm_medium') || first.utmMedium || undefined,
    utmCampaign: params.get('utm_campaign') || first.utmCampaign || undefined,
    utmContent: params.get('utm_content') || first.utmContent || undefined,
    utmTerm: params.get('utm_term') || first.utmTerm || undefined,
    entrySource: params.get('from') || first.entrySource || undefined,
    entryPage: first.entryPage || undefined,
    referrerHost: first.referrerHost || undefined,
    clickId: first.clickId || undefined,
    clickIdType: first.clickIdType || undefined,
  };
};

export async function routeLead(leadData: LeadData): Promise<LeadResponse> {
  const enrichedData = {
    ...leadData,
    timestamp: new Date().toISOString(),
    pageUrl: leadData.pageUrl || (typeof window !== 'undefined' ? window.location.href : ''),
    userAgent: leadData.userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
    referrer: leadData.referrer || (typeof document !== 'undefined' ? document.referrer : '') || 'direct',
    metadata: {
      ...getAttribution(),
      ...leadData.metadata,
    },
  };

  try {
    const response = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enrichedData),
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || !payload.success) {
      return {
        success: false,
        destination: 'failed',
        error: payload.error || `Lead API returned ${response.status}`,
      };
    }

    // The API answers `honeypot: true` (and `success: true`, so a bot gets no
    // signal) when the hidden field was filled. That is not a lead.
    if (!payload.honeypot) trackFormSubmit(`lead_${enrichedData.source}`);
    return {
      success: true,
      destination: 'server',
      error: payload.warnings?.join('; '),
      stored: payload.stored,
      airtableSynced: payload.airtableSynced,
      marketingSubscribed: payload.marketingSubscribed,
      notificationSent: payload.notificationSent,
      userEmailSent: payload.userEmailSent,
    };
  } catch (error) {
    return {
      success: false,
      destination: 'failed',
      error: error instanceof Error ? error.message : 'Lead delivery failed',
    };
  }
}
