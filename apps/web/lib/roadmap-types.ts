/** Roadmap API contracts mirrored from apps/api (domains/roadmap). */

export interface RoadmapTask {
  id: number;
  order: number;
  title: string;
  description: string | null;
  kind: string;
  skill_name: string | null;
  estimated_minutes: number;
  depends_on: number[];
  depends_on_keys: string[];
  status: string;
}

export interface RoadmapMilestone {
  id: number;
  order: number;
  title: string;
  description: string | null;
  rationale: string | null;
  status: string;
  estimated_hours: number;
  progress: number;
  tasks: RoadmapTask[];
}

export interface RoadmapPhase {
  id: number;
  order: number;
  title: string;
  description: string | null;
  rationale: string | null;
  focus_skills: string[];
  status: string;
  estimated_hours: number;
  progress: number;
  milestones: RoadmapMilestone[];
}

export interface RoadmapDetail {
  id: number;
  title: string;
  generator: string;
  version: number;
  is_current: boolean;
  status: string;
  progress: number;
  done_minutes: number;
  total_minutes: number;
  estimated_hours: number;
  phases: RoadmapPhase[];
  created_at: string;
  change_note: string | null;
}

export interface RoadmapSummary {
  id: number;
  title: string;
  generator: string;
  version: number;
  is_current: boolean;
  status: string;
  progress: number;
  estimated_hours: number;
  created_at: string;
  change_note: string | null;
}

export interface RoadmapTimeline {
  week_start: string;
  today: string;
  weekly_capacity_hours: number;
  capacity_assumed: boolean;
  total_weeks: number;
  phases: {
    id: number;
    title: string;
    status: string;
    progress: number;
    estimated_hours: number;
    start_week: string;
    end_week: string;
    weeks: number;
  }[];
  note: string;
}

export interface AdaptationRecommendation {
  id: string;
  type: string;
  title: string;
  reason: string;
  detail: Record<string, unknown>;
}
