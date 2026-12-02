'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ADMIN_USERS_QUERY_KEY } from '@/lib/admin-users-query';

/** "Back to Users", returning to the search and filters the admin left. */
export function BackToUsersLink() {
  const router = useRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    let query: string | null = null;
    try {
      query = sessionStorage.getItem(ADMIN_USERS_QUERY_KEY);
    } catch {
      // Storage blocked: the plain Users list is fine.
    }
    if (!query) return;
    event.preventDefault();
    router.push(`/admin/users?${query}`);
  };

  return (
    <Button asChild variant="ghost" size="sm">
      <Link href="/admin/users" onClick={handleClick}>
        &larr; Back to Users
      </Link>
    </Button>
  );
}
