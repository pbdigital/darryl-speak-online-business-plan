import { getAdminUser } from '@/lib/api/admin-users-server';
import { AdminUser, UserPlanSection } from '@/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { UserDetailActions } from '@/components/admin/user-detail-actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

const SECTION_DISPLAY_NAMES: Record<string, string> = {
  reflection: 'Annual Reflection & Intention Setting',
  swot: 'SWOT Analysis',
  'income-planning': 'Vision, Goals & Income Planning',
  mindset: 'Mindset, Self-Care & Motivation',
  accountability: 'Accountability & Progress Tracking',
};

const SECTION_ORDER = [
  'reflection',
  'swot',
  'income-planning',
  'mindset',
  'accountability',
];

function formatDate(dateString: string | null): string {
  if (!dateString) return 'Never';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(dateString: string | null): string {
  if (!dateString) return 'Never';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getSectionStatus(section: UserPlanSection | undefined) {
  if (!section) {
    return { label: 'Not Started', variant: 'outline' as const };
  }

  const data = section.data;
  const hasData =
    data &&
    typeof data === 'object' &&
    Object.keys(data).length > 0;

  if (!hasData) {
    return { label: 'Not Started', variant: 'outline' as const };
  }

  // Check if all fields have values (simplified heuristic)
  const values = Object.values(data);
  const filledCount = values.filter(
    (v) => v !== null && v !== undefined && v !== ''
  ).length;

  if (filledCount === values.length) {
    return { label: 'Complete', variant: 'default' as const };
  }

  return { label: 'In Progress', variant: 'secondary' as const };
}

interface UserDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function UserDetailPage({ params }: UserDetailPageProps) {
  const { id } = await params;
  let user: AdminUser | null = null;
  let planSections: UserPlanSection[] = [];

  try {
    const data = await getAdminUser(id, true);
    user = data.user;
    planSections = data.planSections ?? [];
  } catch (error) {
    console.error('Error fetching admin user:', error);
  }

  if (!user) {
    notFound();
  }

  const sectionMap = new Map(
    planSections.map((s) => [s.section_key, s])
  );

  const userName =
    user.first_name || user.last_name
      ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
      : 'Unnamed User';

  const completionPercentage =
    user.total_sections > 0
      ? Math.round((user.sections_completed / user.total_sections) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/users">&larr; Back to Users</Link>
        </Button>
      </div>

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{userName}</h1>
        <p className="text-gray-600 mt-1">{user.email || 'No email'}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Info Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Name</dt>
                <dd className="mt-1 text-sm text-gray-900">{userName}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Email</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {user.email || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Auth Provider
                </dt>
                <dd className="mt-1">
                  {user.auth_provider === 'wordpress' ? (
                    <Badge className="bg-blue-100 text-blue-800">
                      POWER AGENT&reg;
                    </Badge>
                  ) : (
                    <Badge variant="outline">
                      {user.auth_provider || 'Email'}
                    </Badge>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Role</dt>
                <dd className="mt-1">
                  {user.is_admin ? (
                    <Badge className="bg-purple-100 text-purple-800">
                      Admin
                    </Badge>
                  ) : (
                    <Badge variant="outline">User</Badge>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Account Created
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatDate(user.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Last Sign In
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatDateTime(user.last_sign_in_at)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Actions Card */}
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <UserDetailActions
              userId={user.id}
              userName={userName}
              userEmail={user.email}
              authProvider={user.auth_provider}
            />
          </CardContent>
        </Card>
      </div>

      {/* Plan Completion Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Plan Completion
              {user.has_plan && (
                <Badge
                  className="ml-3"
                  variant={completionPercentage === 100 ? 'default' : 'secondary'}
                >
                  {completionPercentage}%
                </Badge>
              )}
            </CardTitle>
            {user.has_plan && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/users/${user.id}/plan`}>
                  View Full Plan
                </Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!user.has_plan ? (
            <p className="text-sm text-gray-500">
              This user has not started a business plan yet.
            </p>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Section</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SECTION_ORDER.map((key) => {
                    const section = sectionMap.get(key);
                    const status = getSectionStatus(section);
                    return (
                      <TableRow key={key}>
                        <TableCell className="font-medium">
                          {SECTION_DISPLAY_NAMES[key]}
                        </TableCell>
                        <TableCell>
                          {status.label === 'Complete' ? (
                            <Badge className="bg-green-100 text-green-800">
                              Complete
                            </Badge>
                          ) : (
                            <Badge variant={status.variant}>
                              {status.label}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-gray-500">
                          {section
                            ? formatDateTime(section.updated_at)
                            : '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
