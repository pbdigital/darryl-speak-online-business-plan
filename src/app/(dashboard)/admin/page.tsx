import { getAdminUsers } from '@/lib/api/admin-users-server';
import { formatAdminDate } from '@/lib/admin-dates';
import type { AdminUser } from '@/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

// Counted from the same list as the Users page, so the numbers match it:
// confirmed sign-ups only, with unconfirmed ones shown separately.
async function getAdminStats() {
  let users: AdminUser[] = [];
  try {
    users = await getAdminUsers();
  } catch (error) {
    console.error('Error fetching admin stats:', error);
  }

  const confirmed = users.filter((user) => user.email_confirmed_at);
  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  return {
    totalUsers: confirmed.length,
    waitingForConfirmation: users.length - confirmed.length,
    usersThisWeek: confirmed.filter((user) => new Date(user.created_at).getTime() >= oneWeekAgo).length,
    plansStarted: confirmed.filter((user) => user.sections_completed > 0).length,
    recentUsers: [...confirmed]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5),
  };
}

export default async function AdminDashboardPage() {
  const stats = await getAdminStats();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Overview of platform activity and users
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">
              Confirmed Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
            {stats.waitingForConfirmation > 0 && (
              <p className="text-sm text-gray-500 mt-1">
                {stats.waitingForConfirmation} waiting for confirmation
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">
              New This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats.usersThisWeek}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">
              Plans Started
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats.plansStarted}</p>
            <p className="text-sm text-gray-500 mt-1">At least one section saved</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/admin/users"
              className="block p-3 rounded-lg border hover:bg-gray-50 transition-colors"
            >
              <p className="font-medium text-gray-900">View All Users</p>
              <p className="text-sm text-gray-600">
                Search, filter, and manage user accounts
              </p>
            </Link>
            <a
              href="/admin/users/export"
              download
              className="block p-3 rounded-lg border hover:bg-gray-50 transition-colors"
            >
              <p className="font-medium text-gray-900">Export User Data</p>
              <p className="text-sm text-gray-600">
                Download user list as CSV
              </p>
            </a>
            <Link
              href="/admin/team"
              className="block p-3 rounded-lg border hover:bg-gray-50 transition-colors"
            >
              <p className="font-medium text-gray-900">Manage Admin Team</p>
              <p className="text-sm text-gray-600">
                Add or remove admin access
              </p>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Confirmed Signups</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentUsers.length === 0 ? (
              <p className="text-gray-600 text-sm">No users yet</p>
            ) : (
              <ul className="space-y-3">
                {stats.recentUsers.map((user) => (
                  <li key={user.id} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {user.first_name && user.last_name
                          ? `${user.first_name} ${user.last_name}`
                          : 'Unnamed User'}
                      </p>
                      <p className="text-sm text-gray-600">
                        {formatAdminDate(user.created_at)}
                      </p>
                    </div>
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
