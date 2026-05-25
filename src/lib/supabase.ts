import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'job_seeker' | 'recruiter' | 'admin';
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  location: string | null;
  website: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  skills: string[];
  experience: Json[];
  education: Json[];
  languages: string[];
  preferred_salary_min: number | null;
  preferred_salary_max: number | null;
  preferred_location: string | null;
  work_type: 'remote' | 'hybrid' | 'onsite' | 'any' | null;
  resume_url: string | null;
  profile_completed: number;
  is_online: boolean;
  last_seen: string | null;
  is_verified: boolean;
  is_blocked: boolean;
  two_factor_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type Company = {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  website: string | null;
  industry: string | null;
  company_size: string | null;
  founded_year: number | null;
  headquarters: string | null;
  location: string | null;
  owner_id: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
};

export type Job = {
  id: string;
  title: string;
  company_id: string;
  company?: Company;
  recruiter_id: string;
  recruiter?: Profile;
  description: string;
  responsibilities: Json[];
  requirements: Json[];
  benefits: Json[];
  skills: string[];
  location: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  experience_min: number;
  experience_max: number | null;
  job_type: 'full_time' | 'part_time' | 'internship' | 'contract' | 'freelance';
  work_type: 'remote' | 'hybrid' | 'onsite';
  num_openings: number;
  posted_at: string;
  deadline: string | null;
  status: 'active' | 'closed' | 'draft' | 'expired';
  is_featured: boolean;
  is_urgent: boolean;
  application_count: number;
  view_count: number;
  ai_match_enabled: boolean;
  created_at: string;
  updated_at: string;
  match_score?: number;
  is_saved?: boolean;
  is_applied?: boolean;
};

export type JobApplication = {
  id: string;
  job_id: string;
  job?: Job;
  applicant_id: string;
  applicant?: Profile;
  recruiter_id: string | null;
  resume_url: string | null;
  cover_letter: string | null;
  status: 'applied' | 'under_review' | 'shortlisted' | 'interview_scheduled' | 'selected' | 'rejected' | 'withdrawn';
  notes: string | null;
  match_score: number | null;
  applied_at: string;
  updated_at: string;
};

export type Conversation = {
  id: string;
  participant_one: string;
  participant_two: string;
  job_id: string | null;
  last_message_at: string;
  created_at: string;
  other_user?: Profile;
  last_message?: Message;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string | null;
  message_type: 'text' | 'image' | 'file' | 'resume' | 'voice';
  file_url: string | null;
  is_read: boolean;
  is_edited: boolean;
  is_deleted: boolean;
  reactions: Json;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  type: 'new_message' | 'application_update' | 'profile_view' | 'interview_scheduled' | 'job_match' | 'job_alert' | 'post_like' | 'post_comment' | 'new_follower';
  title: string;
  message: string;
  data: Json;
  is_read: boolean;
  created_at: string;
};

export type SavedJob = {
  id: string;
  user_id: string;
  job_id: string;
  job?: Job;
  created_at: string;
};

export type Interview = {
  id: string;
  application_id: string;
  job_id: string;
  candidate_id: string;
  recruiter_id: string;
  scheduled_at: string;
  duration_minutes: number;
  type: 'phone' | 'video' | 'onsite' | 'technical';
  location: string | null;
  meeting_link: string | null;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  created_at: string;
  updated_at: string;
};

export type SocialPost = {
  id: string;
  author_id: string;
  author?: Profile;
  company_id: string | null;
  company?: Company;
  content: string;
  images: string[];
  post_type: 'update' | 'announcement' | 'success_story' | 'discussion';
  visibility: 'public' | 'followers';
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  is_liked?: boolean;
};

export type PostComment = {
  id: string;
  post_id: string;
  author_id: string;
  author?: Profile;
  content: string;
  parent_id: string | null;
  created_at: string;
};

export type ProfileView = {
  id: string;
  profile_id: string;
  viewer_id: string | null;
  viewed_at: string;
};
