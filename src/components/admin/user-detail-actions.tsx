'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { resetUserAccess } from '@/lib/api/admin-users';
import { toast } from 'sonner';

interface UserDetailActionsProps {
  userId: string;
  userName: string;
  userEmail: string | null;
  authProvider: string | null;
  /** False until they click the link in the confirmation email. */
  emailConfirmed: boolean;
}

export function UserDetailActions({
  userId,
  userName,
  userEmail,
  authProvider,
  emailConfirmed,
}: UserDetailActionsProps) {
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isSSO = authProvider === 'wordpress';

  const handleResetAccess = async () => {
    setIsLoading(true);

    const response = await resetUserAccess(userId);

    if (response.success) {
      toast.success(response.data?.message || 'Password reset email sent.');
      setShowResetDialog(false);
    } else {
      toast.error(
        response.errors?.[0]?.message || 'Failed to reset user access.'
      );
    }

    setIsLoading(false);
  };

  return (
    <div className="space-y-3">
      {!isSSO && !emailConfirmed ? (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-sm text-amber-800">
            They haven&apos;t confirmed their email yet, so they can&apos;t sign
            in and there&apos;s no password to reset.
          </p>
        </div>
      ) : isSSO ? (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            This user authenticates via POWER AGENT&reg; SSO. Their access is
            managed through the Power Agent portal. No password reset is
            available for SSO users.
          </p>
        </div>
      ) : (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => setShowResetDialog(true)}
        >
          Send Password Reset Email
        </Button>
      )}

      {/* Reset Access Confirmation Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset User Access</DialogTitle>
            <DialogDescription>
              This will send a password reset email to{' '}
              <strong>{userEmail}</strong> ({userName}). They will need to click
              the link in the email to set a new password.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowResetDialog(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button onClick={handleResetAccess} disabled={isLoading}>
              {isLoading ? 'Sending...' : 'Send Reset Email'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
