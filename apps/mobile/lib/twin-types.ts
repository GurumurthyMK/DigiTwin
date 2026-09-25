/** API contracts mirrored from apps/api (identity → twin). */

export interface UserPublic {
  id: number;
  email: string;
  display_name: string;
  created_at: string;
}

export interface AuthResponse {
  user: UserPublic;
  access_token: string;
  token_type: string;
}

export interface OnboardingStatus {
  completed: boolean;
  profile_completeness: number;
}

export interface SkillWithEvidence {
  id: number;
  name: string;
  confidence: number;
  band: string;
  evidence_confidence: string;
  evidence: string[];
}

export interface TwinAggregate {
  twin: {
    stage: string;
    weekly_capacity_hours: number;
    pace: { verdict: string; weekly_capacity_hours: number; required_weekly_hours: number; timeline_months: number; explanation: string };
    strengths: string[];
    development_areas: { skill: string; confidence: number; reason: string }[];
    stage_explanation: string;
    capacity_explanation: string;
    interests_note: string;
    builder: string;
    created_at: string;
    updated_at: string;
    latest_snapshot: { id: number; reason: string; created_at: string } | null;
  };
  education: {
    university: string; degree: string; department: string; year: number; semester: number; subjects: string[];
  } | null;
  goal: { id: number; target_role: string; domain: string | null; outcome: string | null; timeline_months: number } | null;
  profile: {
    interests: string[]; experience_text: string | null; projects: string[];
    weekday_hours: number; weekend_hours: number; preferred_windows: string[];
    learning_formats: string[]; study_style: string | null; onboarding_completed: boolean;
  } | null;
  skills: SkillWithEvidence[];
  profile_completeness: number;
}

export interface OnboardingPayload {
  education: { university: string; degree: string; department: string; year: number; semester: number; subjects: string[] };
  skills: { name: string; confidence: number }[];
  goal: { target_role: string; domain?: string; outcome?: string; timeline_months: number };
  current_state: { interests: string[]; experience_text?: string; projects: string[] };
  availability: { weekday_hours: number; weekend_hours: number; preferred_windows: string[] };
  preferences: { learning_formats: string[]; study_style?: string };
}
