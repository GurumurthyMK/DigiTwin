/** Study API contracts mirrored from apps/api (domains/study). */

export interface StudySessionItem {
  id: number;
  roadmap_task_id: number;
  task_title: string;
  skill_name: string | null;
  kind: string;
  scheduled_date: string;
  minutes_planned: number;
  minutes_actual: number | null;
  order: number;
  status: string;
  derived_state: string;
  reason: string | null;
  overflow: boolean;
  rescheduled_from_id: number | null;
  resources?: LinkedResource[];
}

export interface LinkedResource {
  id?: number;
  title: string;
  kind: string;
  minutes: number;
  skill: string;
  url: string | null;
  note: string | null;
}

export interface StudyDay {
  day: string;
  kind: string;
  budget_minutes: number;
  used_minutes: number;
  sessions: StudySessionItem[];
  explanation: string;
}

export interface StudyPlan {
  id: number;
  roadmap_id: number;
  week_start: string;
  status: string;
  total_minutes: number;
  explanation: string;
  days: StudyDay[];
  deferred: { task_id: number; title: string; minutes: number; reason: string }[];
  missed_count: number;
  created_at: string;
}

export interface StudyResource {
  title: string;
  kind: string;
  minutes: number;
  skill: string;
  url: string;
  note: string;
}

export interface Consistency {
  streak_days: number;
  sessions_completed_14d: number;
  minutes_14d: number;
  completion_rate_14d: number;
  explanation: string;
}

export interface AssistResult {
  title: string;
  body: string;
  bullets: string[];
  applied: boolean;
  changes: { session_id: number; title: string; to: string }[];
}
