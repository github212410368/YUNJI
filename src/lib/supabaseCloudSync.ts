import { getSupabaseBrowserClient } from "@/lib/supabase";
import { countWeeklyCarbModes, toDateIso } from "@/lib/taiwanHolidays";
import type {
  BodyMeasurements,
  HabitLog,
  MealCalorieEntry,
  PeriodPhase,
  PostComment,
  SchedulePlannerState,
  ScheduleWorkoutEntry,
  WeeklyCarbSchedule,
  XiaohongshuNote,
} from "@/types/yunji";

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "剛剛";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "剛剛";
  if (diffMin < 60) return `${diffMin} 分鐘前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} 小時前`;
  return `${Math.floor(diffHr / 24)} 天前`;
}

export async function syncScheduleToSupabase(
  schedule: SchedulePlannerState
): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return;
    const counts = countWeeklyCarbModes(schedule.weeklyCarbPlan);
    await sb.from("user_schedule_states").upsert(
      {
        auth_user_id: uid,
        weekly_carb_plan: schedule.weeklyCarbPlan,
        weekly_high_carb_days: counts.high,
        weekly_low_carb_days: counts.low,
        sleep_hours: schedule.sleepHours,
        sleep_quality: schedule.sleepQuality,
        measurements: schedule.measurements,
        period_enabled: schedule.periodEnabled,
        period_phase: schedule.periodPhase,
        period_note: schedule.periodNote,
        workouts: schedule.workouts,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "auth_user_id" }
    );
  } catch {
    // Non-blocking best-effort cloud sync
  }
}

export async function loadScheduleFromSupabase(): Promise<Partial<SchedulePlannerState> | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return null;

    const { data: row, error } = await sb
      .from("user_schedule_states")
      .select("*")
      .eq("auth_user_id", uid)
      .maybeSingle();

    if (error || !row) return null;

    return {
      weeklyCarbPlan: row.weekly_carb_plan as WeeklyCarbSchedule,
      weeklyHighCarbDays: Number(row.weekly_high_carb_days ?? 2),
      weeklyLowCarbDays: Number(row.weekly_low_carb_days ?? 3),
      sleepHours: Number(row.sleep_hours ?? 7.5),
      sleepQuality: (row.sleep_quality as SchedulePlannerState["sleepQuality"]) || "良好",
      measurements: row.measurements as BodyMeasurements,
      periodEnabled: Boolean(row.period_enabled),
      periodPhase: (row.period_phase as PeriodPhase) || "濾泡期",
      periodNote: String(row.period_note ?? ""),
      workouts: Array.isArray(row.workouts)
        ? (row.workouts as ScheduleWorkoutEntry[])
        : [],
    };
  } catch {
    return null;
  }
}

export async function syncTodayHabitToSupabase(habit: HabitLog): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return;
    const logDate = toDateIso(new Date());
    await sb.from("daily_habit_logs").upsert(
      {
        auth_user_id: uid,
        log_date: logDate,
        water_intake_ml: habit.waterIntakeMl,
        water_goal_ml: habit.waterGoalMl,
        heart_rate_bpm: habit.heartRateBpm ?? 74,
        daily_steps: habit.dailySteps ?? 0,
        sleep_hours: habit.sleepHours,
        meal_logs: habit.mealLogs,
        checked_in: habit.checkedIn,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "auth_user_id,log_date" }
    );
  } catch {
    // Non-blocking best-effort cloud sync
  }
}

export async function loadTodayHabitFromSupabase(): Promise<Partial<HabitLog> | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return null;
    const logDate = toDateIso(new Date());

    const { data: row, error } = await sb
      .from("daily_habit_logs")
      .select("*")
      .eq("auth_user_id", uid)
      .eq("log_date", logDate)
      .maybeSingle();

    if (error || !row) return null;

    return {
      date: logDate,
      waterIntakeMl: Number(row.water_intake_ml ?? 0),
      waterGoalMl: Number(row.water_goal_ml ?? 2000),
      heartRateBpm:
        typeof row.heart_rate_bpm === "number" ? row.heart_rate_bpm : undefined,
      dailySteps:
        typeof row.daily_steps === "number" ? row.daily_steps : undefined,
      sleepHours: Number(row.sleep_hours ?? 7.5),
      mealLogs: Array.isArray(row.meal_logs)
        ? (row.meal_logs as MealCalorieEntry[])
        : [],
      checkedIn: Boolean(row.checked_in),
    };
  } catch {
    return null;
  }
}

export async function loadCommunityNotesFromSupabase(): Promise<{
  notes: XiaohongshuNote[];
  likedNoteIds: string[];
} | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  try {
    const [{ data: sessionData }, notesRes, likesRes, commentsRes] =
      await Promise.all([
        sb.auth.getSession(),
        sb
          .from("community_notes")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        sb.from("community_note_likes").select("note_id, auth_user_id"),
        sb
          .from("community_note_comments")
          .select("*")
          .order("created_at", { ascending: true }),
      ]);

    if (notesRes.error || !notesRes.data) return null;

    const uid = sessionData.session?.user?.id || null;
    const likesByNote = new Map<string, number>();
    const userLikedIds: string[] = [];

    for (const lk of likesRes.data || []) {
      const nid = String(lk.note_id);
      likesByNote.set(nid, (likesByNote.get(nid) || 0) + 1);
      if (uid && lk.auth_user_id === uid) {
        userLikedIds.push(nid);
      }
    }

    const commentsByNote = new Map<string, PostComment[]>();
    for (const cm of commentsRes.data || []) {
      const nid = String(cm.note_id);
      const list = commentsByNote.get(nid) || [];
      list.push({
        id: String(cm.id),
        authorName: String(cm.author_name || "雲集學員"),
        avatarInitials: String(cm.avatar_initials || "YJ"),
        content: String(cm.content || ""),
        timeAgo: formatRelativeTime(String(cm.created_at || "")),
      });
      commentsByNote.set(nid, list);
    }

    const notes: XiaohongshuNote[] = notesRes.data.map((row) => {
      const id = String(row.id);
      return {
        id,
        authorName: String(row.author_name || "雲集學員"),
        avatarInitials: String(row.avatar_initials || "YJ"),
        title: String(row.title || ""),
        body: String(row.body || ""),
        tags: Array.isArray(row.tags) ? (row.tags as string[]) : ["#雲集筆記"],
        imageUrl: row.image_url ? String(row.image_url) : undefined,
        coverGradient: String(
          row.cover_gradient || "from-[#18181B] via-[#3F3F46] to-[#FF5500]"
        ),
        coverBadge: String(row.cover_badge || "運動筆記"),
        aspectClass: row.image_url ? "h-48" : "h-40",
        likes: likesByNote.get(id) || 0,
        commentsList: commentsByNote.get(id) || [],
        createdAt: formatRelativeTime(String(row.created_at || "")),
      };
    });

    return { notes, likedNoteIds: userLikedIds };
  } catch {
    return null;
  }
}

export async function publishCommunityNoteToSupabase(
  note: XiaohongshuNote
): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return false;

    const { error } = await sb.from("community_notes").insert({
      id: note.id,
      auth_user_id: uid,
      author_name: note.authorName,
      avatar_initials: note.avatarInitials,
      title: note.title,
      body: note.body,
      tags: note.tags,
      image_url: note.imageUrl ?? null,
      cover_gradient: note.coverGradient,
      cover_badge: note.coverBadge,
    });
    if (error) return false;

    // Auto-like own new note in likes table
    await sb
      .from("community_note_likes")
      .upsert(
        { note_id: note.id, auth_user_id: uid },
        { onConflict: "note_id,auth_user_id" }
      );
    return true;
  } catch {
    return false;
  }
}

export async function toggleNoteLikeInSupabase(
  noteId: string,
  shouldLike: boolean
): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return;
    // Skip local seed notes that aren't in cloud DB
    if (noteId.startsWith("note_0")) return;

    if (shouldLike) {
      await sb
        .from("community_note_likes")
        .upsert(
          { note_id: noteId, auth_user_id: uid },
          { onConflict: "note_id,auth_user_id" }
        );
    } else {
      await sb
        .from("community_note_likes")
        .delete()
        .eq("note_id", noteId)
        .eq("auth_user_id", uid);
    }
  } catch {
    // Non-blocking
  }
}

export async function addNoteCommentInSupabase(
  noteId: string,
  authorName: string,
  avatarInitials: string,
  content: string
): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return;
    if (noteId.startsWith("note_0")) return;

    await sb.from("community_note_comments").insert({
      note_id: noteId,
      auth_user_id: uid,
      author_name: authorName,
      avatar_initials: avatarInitials,
      content,
    });
  } catch {
    // Non-blocking
  }
}
