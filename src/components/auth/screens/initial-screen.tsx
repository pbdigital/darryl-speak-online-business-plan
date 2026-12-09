'use client';

import { Button } from '@/components/ui/button';
import {
  AuthHeader,
  AuthFooter,
  AuthDivider,
  SsoButton,
} from '@/components/auth/ui';

interface InitialScreenProps {
  onPowerAgentSso?: () => void;
  onSignup: () => void;
  onEmailLogin: () => void;
  externalError?: string | null;
  onClearError?: () => void;
}

export function InitialScreen({
  onPowerAgentSso,
  onSignup,
  onEmailLogin,
  externalError,
  onClearError,
}: InitialScreenProps) {
  const error = externalError;
  const clearError = () => onClearError?.();

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Your business plan"
        subtitle="Plan your year, step by step"
      />

      {/* Error Message */}
      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-100">
          {error}
        </div>
      )}

      {/* New here */}
      <div className="space-y-2">
        <p className="text-center text-sm font-medium text-gray-700">New here?</p>
        <Button
          type="button"
          size="xl"
          className="w-full"
          onClick={() => {
            clearError();
            onSignup();
          }}
        >
          Start your free plan
        </Button>
        <p className="text-center text-xs text-gray-500">Free for 30 days.</p>
      </div>

      {/* Coming back to a plan */}
      <div className="space-y-2">
        <p className="text-center text-sm font-medium text-gray-700">
          Already started your plan?
        </p>
        <Button
          type="button"
          variant="outline"
          size="xl"
          className="w-full border-gray-300 text-gray-900"
          onClick={() => {
            clearError();
            onEmailLogin();
          }}
        >
          Log in with email
        </Button>
      </div>

      <AuthDivider text="or" />

      {/* POWER AGENT members */}
      <div className="space-y-2">
        <p className="text-center text-sm font-medium text-gray-700">
          POWER AGENT® member?
        </p>
        <SsoButton
          provider="power-agent"
          onClick={() => {
            clearError();
            onPowerAgentSso?.();
          }}
          disabled={!onPowerAgentSso}
        />
      </div>

      <AuthFooter className="pt-6" />
    </div>
  );
}
