import { after, NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { recordPlanEvent } from '@/lib/keap/events';
import { sendRegistrationEvent } from '@/lib/meta-capi';
import {
  EXPIRED_LINK_MESSAGE,
  LINK_PAGE_PATH,
  hasLinkToken,
  linkPageQuery,
  readEmailLink,
} from '@/lib/email-link';

/**
 * Email link landing route for sign-up confirmation and password reset.
 *
 * Opening the link (GET) checks nothing. It sends the person on to a page with
 * a button, and the token is only checked when that button posts back here.
 * Mail scanners open links to check them, and checking the token on that first
 * open used it up before the person clicked (Ruth, 20 Dec 2026). Links already
 * sitting in inboxes point here too, so they get the button page as well.
 */
export async function GET(request: NextRequest) {
  const link = readEmailLink(request.nextUrl.searchParams);
  if (!hasLinkToken(link)) return redirectToLogin(request);

  const page = new URL(LINK_PAGE_PATH, request.url);
  page.search = linkPageQuery(link);
  return NextResponse.redirect(page, 303);
}

/**
 * The button on the link page posts here. Accepts either a token hash (our
 * email templates, works on any device) or a PKCE code (Supabase's default
 * templates). On success the session cookie is set and the person is sent on
 * to `next`.
 */
export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirectToLogin(request);
  }
  const link = readEmailLink({
    get: (name) => {
      const value = form.get(name);
      return typeof value === 'string' ? value : null;
    },
  });

  const supabase = await createClient();

  let error: unknown = null;
  if (link.tokenHash && link.type) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type }));
  } else if (link.code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(link.code));
  } else {
    error = new Error('Missing token');
  }

  if (error) {
    console.error('Email link verification failed:', error);
    return redirectToLogin(request);
  }

  await recordSignUp(supabase, request);

  // 303 so the browser follows with a GET, not a second POST.
  return NextResponse.redirect(new URL(link.next, request.url), 303);
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('error', EXPIRED_LINK_MESSAGE);
  return NextResponse.redirect(loginUrl, 303);
}

/**
 * Tags a confirmed free user as signed up in Keap and, the first time only,
 * reports the sign-up to Meta with the event_id the browser pixel used.
 * recordPlanEvent records each event once per user, so repeat visits here are
 * harmless. A failure is logged and never blocks sign-in.
 */
async function recordSignUp(
  supabase: Awaited<ReturnType<typeof createClient>>,
  request: NextRequest
) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email_confirmed_at) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('account_type')
      .eq('id', user.id)
      .maybeSingle();
    if (profile?.account_type !== 'free') return;

    const { recorded } = await recordPlanEvent(user.id, 'signed_up', { defer: after });
    if (!recorded || !user.email) return;

    const metadata = user.user_metadata ?? {};
    const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined);
    const event = {
      email: user.email,
      eventId: text(metadata.meta_event_id) ?? user.id,
      eventTime: new Date(),
      eventSourceUrl: new URL('/register', request.url).toString(),
      clientUserAgent: request.headers.get('user-agent') ?? undefined,
      clientIpAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || undefined,
      fbp: text(metadata.fbp),
      fbc: text(metadata.fbc),
    };
    after(() => sendRegistrationEvent(event));
  } catch (err) {
    console.error('Failed to record signed_up plan event:', err);
  }
}
