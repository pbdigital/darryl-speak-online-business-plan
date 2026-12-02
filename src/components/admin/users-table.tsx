'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AdminUser } from '@/types/admin';
import { setUserPlanLock } from '@/lib/api/admin-users';
import { formatAdminDate } from '@/lib/admin-dates';
import { matchesCompletion } from '@/lib/admin-users-filter';
import { ADMIN_USERS_QUERY_KEY } from '@/lib/admin-users-query';

interface UsersTableProps {
  users: AdminUser[];
}

const PAGE_SIZE = 20;

export function UsersTable({ users }: UsersTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // The search, filters and page live only in the address, so Back, refresh,
  // the header's Users link and "Back to Users" on a member page always show
  // exactly what the address says. replaceState updates useSearchParams
  // without asking the server for the user list again.
  const pick = (key: string, allowed: string[], fallback: string) => {
    const value = searchParams.get(key);
    return value && allowed.includes(value) ? value : fallback;
  };
  const search = searchParams.get('q') ?? '';
  const authFilter = pick('provider', ['all', 'wordpress', 'email'], 'all');
  const completionFilter = pick('status', ['all', 'not-started', 'in-progress', 'completed'], 'all');
  // Unconfirmed sign-ups can't open a plan and are mostly bots, so they are
  // hidden unless asked for.
  const emailFilter = pick('email', ['confirmed', 'unconfirmed', 'all'], 'confirmed');

  // The box keeps its own text so the cursor stays put while the address
  // catches up. It takes the address's text only when that changes from
  // outside (Back, or the header's Users link).
  const [searchDraft, setSearchDraft] = useState(search);
  const [lastSearch, setLastSearch] = useState(search);
  if (search !== lastSearch) {
    setLastSearch(search);
    if (search !== searchDraft) setSearchDraft(search);
  }
  const requestedPage = (() => {
    const page = Number(searchParams.get('page'));
    return Number.isInteger(page) && page > 1 ? page : 1;
  })();

  const updateView = useCallback(
    (changes: Partial<Record<'q' | 'provider' | 'status' | 'email' | 'page', string>>) => {
      const defaults: Record<string, string> = { q: '', provider: 'all', status: 'all', email: 'confirmed', page: '1' };
      const params = new URLSearchParams(searchParams.toString());
      // Any change other than paging starts again at page 1.
      if (!('page' in changes)) params.delete('page');
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === defaults[key]) params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      try {
        sessionStorage.setItem(ADMIN_USERS_QUERY_KEY, query);
      } catch {
        // Private windows can block storage. The address still keeps the view.
      }
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    },
    [pathname, searchParams]
  );

  // Write typed text to the address after React has painted it. Writing it
  // inside the keystroke re-renders the box before its own update and sends
  // the cursor to the end.
  useEffect(() => {
    if (searchDraft !== search) updateView({ q: searchDraft });
    // Only the typed text should trigger this, not the address catching up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchDraft]);

  // Remember the view the admin is on, for "Back to Users".
  useEffect(() => {
    try {
      sessionStorage.setItem(ADMIN_USERS_QUERY_KEY, searchParams.toString());
    } catch {
      // Storage blocked: Back to Users falls back to the plain list.
    }
  }, [searchParams]);

  const [lockPendingId, setLockPendingId] = useState<string | null>(null);
  const [lockError, setLockError] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      // Search filter
      if (search) {
        const searchLower = search.toLowerCase();
        const matchesName =
          user.first_name?.toLowerCase().includes(searchLower) ||
          user.last_name?.toLowerCase().includes(searchLower);
        const matchesEmail = user.email?.toLowerCase().includes(searchLower);
        if (!matchesName && !matchesEmail) return false;
      }

      // Auth provider filter
      if (authFilter !== 'all') {
        if (authFilter === 'wordpress' && user.auth_provider !== 'wordpress') return false;
        if (authFilter === 'email' && user.auth_provider === 'wordpress') return false;
      }

      // Email confirmation filter
      if (emailFilter === 'confirmed' && !user.email_confirmed_at) return false;
      if (emailFilter === 'unconfirmed' && user.email_confirmed_at) return false;

      // Completion filter
      if (!matchesCompletion(user, completionFilter)) return false;

      return true;
    });
  }, [users, search, authFilter, completionFilter, emailFilter]);

  const totalPages = Math.ceil(filteredUsers.length / PAGE_SIZE);
  // A page number from an old link can be past the end once filters change.
  const currentPage = Math.min(requestedPage, Math.max(1, totalPages));

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, currentPage]);


  const handleRowClick = useCallback(
    (userId: string) => {
      router.push(`/admin/users/${userId}`);
    },
    [router]
  );

  const formatDate = (dateString: string | null) => formatAdminDate(dateString);

  const getCompletionBadge = (user: AdminUser) => {
    if (!user.has_plan || user.sections_completed === 0) {
      return <Badge variant="outline">Not Started</Badge>;
    }
    const percentage = Math.round(
      (user.sections_completed / user.total_sections) * 100
    );
    if (percentage === 100) {
      return <Badge className="bg-green-100 text-green-800">Complete</Badge>;
    }
    return (
      <Badge variant="secondary">
        {percentage}% ({user.sections_completed}/{user.total_sections})
      </Badge>
    );
  };

  const getProviderBadge = (provider: string | null) => {
    if (provider === 'wordpress') {
      return <Badge className="bg-blue-100 text-blue-800">POWER AGENT®</Badge>;
    }
    return <Badge variant="outline">{provider || 'Email'}</Badge>;
  };

  const handleLockChange = async (user: AdminUser, locked: boolean) => {
    setLockPendingId(user.id);
    setLockError(null);

    const response = await setUserPlanLock(user.id, locked);

    if (response.success) {
      router.refresh();
    } else {
      setLockError(
        response.errors?.[0]?.message ||
          `Failed to ${locked ? 'lock' : 'unlock'} ${user.email || 'user'}`
      );
    }

    setLockPendingId(null);
  };

  const getAccessCell = (user: AdminUser) => {
    const isPending = lockPendingId === user.id;
    const canLock = user.account_type === 'free' && !user.locked_at;

    return (
      <div className="flex items-center gap-2">
        {user.account_type === 'member' ? (
          <Badge className="bg-blue-100 text-blue-800">Member</Badge>
        ) : (
          <Badge variant="outline">Free</Badge>
        )}
        {user.locked_at && (
          <Badge
            className="bg-amber-100 text-amber-800"
            title={`Locked ${formatDate(user.locked_at)}${user.lock_source ? ` by ${user.lock_source}` : ''}`}
          >
            Locked
          </Badge>
        )}
        {(user.locked_at || canLock) && (
          <Button
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={(e) => {
              e.stopPropagation();
              handleLockChange(user, !user.locked_at);
            }}
          >
            {isPending ? 'Saving...' : user.locked_at ? 'Unlock' : 'Lock'}
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search by name or email..."
            value={searchDraft}
            onChange={(e) => {
              setSearchDraft(e.target.value);
            }}
          />
        </div>
        <Select
          value={authFilter}
          onValueChange={(value) => {
            updateView({ provider: value });
          }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Auth Provider" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Providers</SelectItem>
            <SelectItem value="wordpress">POWER AGENT® SSO</SelectItem>
            <SelectItem value="email">Email/OAuth</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={completionFilter}
          onValueChange={(value) => {
            updateView({ status: value });
          }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Completion" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="not-started">Not Started</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={emailFilter}
          onValueChange={(value) => {
            updateView({ email: value });
          }}
        >
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="Email" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="confirmed">Confirmed email</SelectItem>
            <SelectItem value="unconfirmed">Waiting for confirmation</SelectItem>
            <SelectItem value="all">All sign-ups</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      <p className="text-sm text-gray-600">
        Showing {paginatedUsers.length} of {filteredUsers.length} users
        {filteredUsers.length !== users.length && ` (filtered from ${users.length})`}
      </p>

      {lockError && <p className="text-sm text-red-600">{lockError}</p>}

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Signed Up</TableHead>
              <TableHead>Last Active</TableHead>
              <TableHead>Provider</TableHead>
              <TableHead>Plan Progress</TableHead>
              <TableHead>Access</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              paginatedUsers.map((user) => (
                <TableRow
                  key={user.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => handleRowClick(user.id)}
                >
                  <TableCell className="font-medium">
                    {user.first_name || user.last_name
                      ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                      : 'Unnamed'}
                    {user.is_admin && (
                      <Badge className="ml-2 bg-purple-100 text-purple-800" variant="secondary">
                        Admin
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{user.email || '-'}</TableCell>
                  <TableCell>{formatDate(user.created_at)}</TableCell>
                  <TableCell>{formatDate(user.last_sign_in_at)}</TableCell>
                  <TableCell>{getProviderBadge(user.auth_provider)}</TableCell>
                  <TableCell>{getCompletionBadge(user)}</TableCell>
                  <TableCell>{getAccessCell(user)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateView({ page: String(Math.max(1, currentPage - 1)) })}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateView({ page: String(Math.min(totalPages, currentPage + 1)) })}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
