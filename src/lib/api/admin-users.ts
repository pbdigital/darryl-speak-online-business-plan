/**
 * Admin Users API client
 * Locks and unlocks a user's plan via the admin-users Edge Function
 */
import { apiRequest, ApiResponse } from './client';
import type { ResetAccessResponse } from '@/types/admin';

interface SetPlanLockResponse {
  userId: string;
  locked: boolean;
}

export async function setUserPlanLock(
  userId: string,
  locked: boolean
): Promise<ApiResponse<SetPlanLockResponse>> {
  return apiRequest<SetPlanLockResponse>('/admin-users', {
    method: 'POST',
    body: JSON.stringify({ userId, action: locked ? 'lock' : 'unlock' }),
  });
}

/**
 * Sends a password reset email to an email-and-password user
 */
export async function resetUserAccess(
  userId: string
): Promise<ApiResponse<ResetAccessResponse>> {
  return apiRequest<ResetAccessResponse>('/admin-users', {
    method: 'POST',
    body: JSON.stringify({ userId, action: 'reset-access' }),
  });
}
