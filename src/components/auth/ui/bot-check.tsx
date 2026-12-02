'use client';

import { useCallback, useRef, type ReactNode } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';

/**
 * Cloudflare Turnstile, checked by Supabase Auth itself (Bot and Abuse
 * Protection), so a bot can't skip it by calling Supabase directly.
 *
 * The widget stays hidden unless Cloudflare needs the person to click.
 * Tokens work once, so callers reset after every Supabase call. Without a
 * site key (local dev) there is no widget and no token, which Supabase accepts
 * while its CAPTCHA setting is off.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** How long a submit waits for Cloudflare's check before sending anyway. */
const TOKEN_WAIT_MS = 15_000;

export interface BotCheck {
  /** The current token, waiting for the check to finish if it hasn't yet. */
  getToken: () => Promise<string | undefined>;
  /** Gets a fresh token for the next try. Call after every Supabase call. */
  reset: () => void;
  /** The widget to place in the form. Null without a site key. */
  widget: ReactNode;
}

export function useBotCheck(): BotCheck {
  const ref = useRef<TurnstileInstance | null>(null);
  // Set when the widget can't run (blocked script, unknown hostname), so a
  // submit doesn't sit waiting for a token that won't come.
  const failedRef = useRef(false);

  const getToken = useCallback(async () => {
    const widget = ref.current;
    if (!SITE_KEY || !widget || failedRef.current) return undefined;
    try {
      return await widget.getResponsePromise(TOKEN_WAIT_MS);
    } catch {
      // Supabase turns the missing token into an error the form shows.
      return undefined;
    }
  }, []);

  const reset = useCallback(() => {
    ref.current?.reset();
  }, []);

  const onSuccess = useCallback(() => {
    failedRef.current = false;
  }, []);

  const onError = useCallback(() => {
    failedRef.current = true;
  }, []);

  const widget = SITE_KEY ? (
    <Turnstile
      ref={ref}
      siteKey={SITE_KEY}
      onSuccess={onSuccess}
      onError={onError}
      className="flex justify-center empty:hidden"
      options={{
        appearance: 'interaction-only',
        size: 'flexible',
        refreshExpired: 'auto',
      }}
    />
  ) : null;

  return { getToken, reset, widget };
}
