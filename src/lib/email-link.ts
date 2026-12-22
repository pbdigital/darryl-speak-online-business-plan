// Email links (sign-up confirmation, password reset) land on a page with a
// button, and the one-time token is only used when that button is pressed.
// Mail scanners (Outlook, MSN, Hotmail and others) open every link in an email
// to check it, and before this change that first open used up the token, so
// the person's own click said "expired". Scanners load pages but don't submit
// forms, so a token behind a POST survives them.

export const LINK_PAGE_PATH = '/confirm-link';

export const EXPIRED_LINK_MESSAGE =
  'That link has expired or was already used. Log in, or ask for a new link.';

const OTP_TYPES = [
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
] as const;

export type EmailLinkType = (typeof OTP_TYPES)[number];

export interface EmailLinkParams {
  tokenHash: string | null;
  type: EmailLinkType | null;
  code: string | null;
  next: string;
}

interface Getter {
  get(name: string): string | null;
}

/** Reads the link's values from a query string or a submitted form. */
export function readEmailLink(params: Getter): EmailLinkParams {
  const rawType = params.get('type');
  return {
    tokenHash: params.get('token_hash') || null,
    type: OTP_TYPES.includes(rawType as EmailLinkType) ? (rawType as EmailLinkType) : null,
    code: params.get('code') || null,
    next: safeNext(params.get('next')),
  };
}

/** True when the link carries something that can be checked. */
export function hasLinkToken(link: EmailLinkParams): boolean {
  return Boolean((link.tokenHash && link.type) || link.code);
}

/** The query string for the button page, carrying the link's values on. */
export function linkPageQuery(link: EmailLinkParams): string {
  const query = new URLSearchParams();
  if (link.tokenHash) query.set('token_hash', link.tokenHash);
  if (link.type) query.set('type', link.type);
  if (link.code) query.set('code', link.code);
  query.set('next', link.next);
  return query.toString();
}

export interface LinkPageCopy {
  title: string;
  body: string;
  button: string;
}

/** What the button page says, by kind of link. */
export function linkPageCopy(link: EmailLinkParams): LinkPageCopy {
  const type = link.type ?? (link.next === '/reset-password' ? 'recovery' : null);
  if (type === 'recovery') {
    return {
      title: 'Set a new password',
      body: 'Press the button below to choose a new password for your plan.',
      button: 'Set my new password',
    };
  }
  if (type === 'signup' || type === 'email') {
    return {
      title: 'Confirm your email',
      body: 'Press the button below to confirm your email and open your plan.',
      button: 'Confirm my email',
    };
  }
  return {
    title: 'Continue to your plan',
    body: 'Press the button below to carry on.',
    button: 'Continue',
  };
}

// Only allow same-site paths, so the link cannot send people elsewhere.
export function safeNext(next: string | null): string {
  // Same-site paths only: a plain path with optional query, nothing that a
  // URL parser could turn into another host (tabs, newlines, //, backslashes)
  if (next && /^\/(?!\/)[A-Za-z0-9\-._~\/?=&%]*$/.test(next)) {
    return next;
  }
  return '/plan';
}
