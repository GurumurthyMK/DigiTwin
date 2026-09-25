/** Analytics contracts mirrored from apps/api (domains/analytics). */

export interface StudyDayPoint {
  date: string;
  minutes: number;
}

export interface SkillTrail {
  name: string;
  baseline: number | null;
  current: number;
  delta: number;
  points: { t: string; confidence: number }[];
}

export interface ProgressPoint {
  date: string;
  minutes: number;
  progress: number;
}

export interface AnalyticsOverview {
  study_days: StudyDayPoint[];
  minutes_30d: number;
  skill_series: SkillTrail[];
  progress_history: ProgressPoint[];
  roadmap: {
    progress: number;
    done_minutes: number;
    total_minutes: number;
    phases: { title: string; progress: number; status: string }[];
  } | null;
  consistency: {
    streak_days: number;
    sessions_completed_14d: number;
    minutes_14d: number;
    completion_rate_14d: number;
    explanation: string;
  };
  totals: { sessions_completed: number; skills_tracked: number; snapshots: number };
}

export interface ActivityItem {
  id: number;
  kind: string;
  minutes: number | null;
  detail: Record<string, unknown>;
  created_at: string | null;
}
