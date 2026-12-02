import { AdminUsersError, getAdminUsers } from '@/lib/api/admin-users-server';
import { buildAdminUsersCsv } from '@/lib/admin-users-csv';

export const dynamic = 'force-dynamic';

// The admin-users Edge Function checks the caller is an admin, so a
// non-admin (or a logged-out visitor) gets a 403 here, never the list.
export async function GET() {
  try {
    const users = await getAdminUsers();
    const date = new Date().toISOString().slice(0, 10);
    // The byte-order mark tells Excel the file is UTF-8, so accented names show correctly.
    return new Response('\uFEFF' + buildAdminUsersCsv(users), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="myplanforsuccess-users-${date}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    if (error instanceof AdminUsersError && (error.status === 401 || error.status === 403)) {
      return new Response('Only admins can export users.', { status: 403 });
    }
    console.error('Users export failed:', error);
    return new Response('The export failed. Please try again in a minute.', { status: 502 });
  }
}
