/** Ecosystem contracts mirrored from apps/api (opportunities, notifications, learning). */

export interface MatchedOpportunity {
  id: number;
  title: string;
  type: string;
  organization: string;
  location: string;
  remote: boolean;
  deadline: string | null;
  required_skills: { name: string; weight: number; minimum: number }[];
  nice_skills: string[];
  min_year: number | null;
  description: string | null;
  source: string;
  source_url: string | null;
  status: string;
  expired: boolean;
  saved: boolean;
  saved_status: string | null;
  relevance: number;
  eligible: boolean;
  ineligible_reason: string | null;
  because: string[];
  gaps: string[];
}

export interface AppNotification {
  id: number;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface Tutor {
  id: number;
  name: string;
  headline: string;
  bio: string | null;
  subjects: string[];
  expertise: string[];
  hourly_rate: number | null;
  rating: number;
  total_sessions: number;
  availability: string[];
  status: string;
  match_note: string | null;
}

export interface TutorSession {
  id: number;
  tutor_id: number;
  tutor_name: string;
  subject: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  note: string | null;
}

export interface ClassItem {
  id: number;
  title: string;
  description: string | null;
  subject: string;
  level: string;
  schedule: { days?: string[]; time?: string; duration_minutes?: number };
  starts_at: string;
  ends_at: string | null;
  capacity: number;
  enrolled_count: number;
  spots_left: number;
  status: string;
  tutor_name: string | null;
  enrollment_status: string | null;
}
