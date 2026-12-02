import { getAdminUsers } from '@/lib/api/admin-users-server';
import { buildAdminUsersCsv } from '@/lib/admin-users-csv';

export const dynamic = 'force-dynamic';

// The admin-users Edge Function checks the caller is an admin, so a
// non-admin (or a logged-out visitor) gets a 403 here, never the list.
export async function GET() {
  try {
    const users = await getAdminUsers();
    const date = new Date().toISOString().slice(0, 10);
    return new Response(buildAdminUsersCsv(users), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="myplanforsuccess-users-${date}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response('Only admins can export users.', { status: 403 });
  }
}
