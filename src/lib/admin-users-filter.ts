import type { AdminUser } from '@/types/admin';

export type CompletionFilter = 'all' | 'not-started' | 'in-progress' | 'completed';

/**
 * The Users list's Status filter. Not Started is everyone with no saved
 * section, whether or not they have a plan record, the same people whose
 * badge says Not Started.
 */
export function matchesCompletion(
  user: Pick<AdminUser, 'sections_completed' | 'total_sections'>,
  filter: string
): boolean {
  if (filter === 'all') return true;
  const done = user.sections_completed;
  if (filter === 'not-started') return done === 0;
  if (filter === 'in-progress') return done > 0 && done < user.total_sections;
  if (filter === 'completed') return done > 0 && done >= user.total_sections;
  return true;
}
