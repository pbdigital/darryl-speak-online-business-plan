import { after, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { CURRENT_PLAN_YEAR } from '@/lib/constants';
import { recordPlanEvent, SECTION_KEYS, type PlanEventKey, type SectionKey } from '@/lib/keap/events';
import { isSectionComplete } from '@/lib/keap/plan-data';
import { allSectionsComplete, hasSavedSinceCreated, type SavedSection } from '@/lib/keap/plan-progress';
import { createServiceClient } from '@/lib/keap/service-client';

interface PlanProgress {
  isMember: boolean;
  started: boolean;
  finished: boolean;
}

/** Where the user's current-year plan stands, read from the saved data. */
async function loadPlanProgress(supabase: SupabaseClient, userId: string): Promise<PlanProgress | null> {
  const { data: plan, error } = await supabase
    .from('business_plans')
    .select('created_at, plan_sections(section_key, data, updated_at)')
    .eq('user_id', userId)
    .eq('year', CURRENT_PLAN_YEAR)
    .maybeSingle();
  if (error) {
    console.error('[plan-events] Plan lookup failed:', error.message);
    return null;
  }
  if (!plan) return null;

  const { data: profile, error: profileError } = await createServiceClient()
    .from('profiles')
    .select('account_type')
    .eq('id', userId)
    .single();
  if (profileError) {
    console.error('[plan-events] Profile lookup failed:', profileError.message);
    return null;
  }

  const sections = (plan.plan_sections ?? []) as SavedSection[];
  const started = hasSavedSinceCreated(plan.created_at, sections);
  return {
    isMember: profile.account_type === 'member',
    started,
    finished:
      started &&
      allSectionsComplete(SECTION_KEYS, sections, (key, data) => isSectionComplete(key as SectionKey, data)),
  };
}

/**
 * Records the POWER AGENT events the plan has reached: started once they save
 * something this year, finished once all five sections are complete as well.
 */
async function recordMemberEvents(progress: PlanProgress, userId: string): Promise<void> {
  if (!progress.isMember || !progress.started) return;
  await recordPlanEvent(userId, `member_started:${CURRENT_PLAN_YEAR}`, { defer: after });
  if (progress.finished) {
    await recordPlanEvent(userId, `member_finished:${CURRENT_PLAN_YEAR}`, { defer: after });
  }
}

/**
 * Records a plan event for the signed-in user: `printed`, `started` (sent
 * after a save) or `section_done:<section>`. Progress is checked against the
 * saved plan data, never taken from the client. For POWER AGENTS, `started`
 * and `section_done` also record the member started and finished events.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: 'Not signed in' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const event = typeof body?.event === 'string' ? body.event : '';

  if (event === 'started') {
    const progress = await loadPlanProgress(supabase, user.id);
    if (!progress) {
      return NextResponse.json({ success: false, error: 'Could not check plan' }, { status: 500 });
    }
    if (!progress.started) {
      return NextResponse.json({ success: false, error: 'Nothing saved yet' }, { status: 409 });
    }
    if (progress.isMember) {
      await recordMemberEvents(progress, user.id);
      return NextResponse.json({ success: true });
    }
    const result = await recordPlanEvent(user.id, 'started', { defer: after });
    if (!result.recorded && result.error) {
      return NextResponse.json({ success: false, error: 'Could not record event' }, { status: 500 });
    }
    return NextResponse.json({ success: true, recorded: result.recorded });
  }

  let eventKey: PlanEventKey;
  if (event === 'printed') {
    eventKey = 'printed';
  } else if (event.startsWith('section_done:')) {
    const sectionKey = event.slice('section_done:'.length) as SectionKey;
    if (!SECTION_KEYS.includes(sectionKey)) {
      return NextResponse.json({ success: false, error: 'Unknown section' }, { status: 400 });
    }

    const { data: section, error } = await supabase
      .from('plan_sections')
      .select('data, business_plans!inner(user_id, year)')
      .eq('section_key', sectionKey)
      .eq('business_plans.user_id', user.id)
      .eq('business_plans.year', CURRENT_PLAN_YEAR)
      .maybeSingle();

    if (error) {
      console.error('[plan-events] Section lookup failed:', error.message);
      return NextResponse.json({ success: false, error: 'Could not check section' }, { status: 500 });
    }
    if (!section || !isSectionComplete(sectionKey, section.data ?? {})) {
      return NextResponse.json({ success: false, error: 'Section is not complete' }, { status: 409 });
    }

    eventKey = `section_done:${sectionKey}`;
  } else {
    return NextResponse.json({ success: false, error: 'Unknown event' }, { status: 400 });
  }

  // The row is recorded now; the Keap sync runs after the response is sent.
  const result = await recordPlanEvent(user.id, eventKey, { defer: after });
  if (!result.recorded && result.error) {
    return NextResponse.json({ success: false, error: 'Could not record event' }, { status: 500 });
  }

  if (eventKey.startsWith('section_done:')) {
    // A member finishing their last section finishes their plan.
    const progress = await loadPlanProgress(supabase, user.id);
    if (progress) await recordMemberEvents(progress, user.id);
  }

  return NextResponse.json({ success: true, recorded: result.recorded });
}
