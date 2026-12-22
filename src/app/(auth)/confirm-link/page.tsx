import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  EXPIRED_LINK_MESSAGE,
  hasLinkToken,
  linkPageCopy,
  readEmailLink,
} from '@/lib/email-link';

export const metadata: Metadata = {
  title: 'Continue',
  robots: { index: false, follow: false },
  // The link's token is in this page's address, so don't pass it on.
  referrer: 'no-referrer',
};

interface ConfirmLinkPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Where sign-up and password reset emails land. Loading this page checks
 * nothing, so a mail scanner opening the link leaves it usable. The button
 * posts the token to /api/auth/confirm, which checks it then. Works without
 * JavaScript.
 */
export default async function ConfirmLinkPage({ searchParams }: ConfirmLinkPageProps) {
  const raw = await searchParams;
  const link = readEmailLink({
    get: (name) => {
      const value = raw[name];
      return typeof value === 'string' ? value : null;
    },
  });

  if (!hasLinkToken(link)) {
    return (
      <Card>
        <h1 className="text-2xl font-semibold text-center text-gray-900">
          This link doesn&apos;t work
        </h1>
        <p className="text-center text-muted-foreground">{EXPIRED_LINK_MESSAGE}</p>
        <Button asChild className="w-full">
          <Link href="/login">Go to log in</Link>
        </Button>
      </Card>
    );
  }

  const copy = linkPageCopy(link);

  return (
    <Card>
      <h1 className="text-2xl font-semibold text-center text-gray-900">{copy.title}</h1>
      <p className="text-center text-muted-foreground">{copy.body}</p>
      <form method="post" action="/api/auth/confirm" className="space-y-4">
        {link.tokenHash && <input type="hidden" name="token_hash" value={link.tokenHash} />}
        {link.type && <input type="hidden" name="type" value={link.type} />}
        {link.code && <input type="hidden" name="code" value={link.code} />}
        <input type="hidden" name="next" value={link.next} />
        <Button type="submit" size="lg" className="w-full">
          {copy.button}
        </Button>
      </form>
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    // Same frame as the log in page, so the step from the email feels familiar.
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-[420px]">
        <div className="flex justify-center mb-8">
          <div
            role="img"
            aria-label="Darryl Davis Seminars"
            className="h-[40px] w-[179px] bg-[#1a2744] mask-[url(/dds-logo-white.png)] mask-contain mask-center mask-no-repeat"
          />
        </div>
        <div className="rounded-2xl bg-white px-6 py-10 sm:px-10 shadow-sm border border-gray-100 space-y-6">
          {children}
        </div>
      </div>
    </div>
  );
}
