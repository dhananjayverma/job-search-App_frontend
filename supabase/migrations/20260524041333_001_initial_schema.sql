/*
  # Job Portal Initial Schema

  ## Overview
  This migration creates the complete database structure for a job portal application with:
  - User management (job seekers, recruiters, admins)
  - Job listings and applications
  - Real-time messaging
  - Notifications
  - Social features
  - Analytics tracking

  ## Tables Created

  ### 1. profiles
  - Stores user information including role (job_seeker, recruiter, admin)
  - Contains profile data, skills, experience, education
  - Links to Supabase auth.users

  ### 2. companies
  - Company information
  - Linked to recruiters who create/manage them

  ### 3. jobs
  - Job listings with full details
  - Salary, location, requirements
  - Status (active, closed, draft)

  ### 4. job_applications
  - Tracks job applications
  - Status flow: applied → under_review → shortlisted → interview → selected/rejected

  ### 5. messages
  - Real-time chat between recruiters and job seekers
  - Supports text, files, images

  ### 6. conversations
  - Groups messages between two users

  ### 7. notifications
  - Real-time notifications for all events

  ### 8. saved_jobs
  - Job seekers can save/bookmark jobs

  ### 9. interviews
  - Scheduled interviews with status tracking

  ### 10. social_posts
  - Updates posted by recruiters/companies
  - Community engagement

  ### 11. post_comments & post_likes
  - Engagement on social posts

  ### 12. user_follows
  - Follow recruiters and companies

  ### 13. profile_views
  - Analytics for profile views

  ### 14. job_analytics
  - Track job views and interactions

  ## Security
  - RLS enabled on all tables
  - Policies restrict data access based on user roles
  - Users can only access their own data unless explicitly allowed
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ###########################################
-- PROFILES TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'job_seeker' CHECK (role IN ('job_seeker', 'recruiter', 'admin')),
  avatar_url TEXT,
  bio TEXT,
  phone TEXT,
  location TEXT,
  website TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  portfolio_url TEXT,
  skills TEXT[] DEFAULT '{}',
  experience JSONB DEFAULT '[]',
  education JSONB DEFAULT '[]',
  languages TEXT[] DEFAULT '{}',
  preferred_salary_min INTEGER,
  preferred_salary_max INTEGER,
  preferred_location TEXT,
  work_type TEXT CHECK (work_type IN ('remote', 'hybrid', 'onsite', 'any')),
  resume_url TEXT,
  profile_completed INTEGER DEFAULT 0,
  is_online BOOLEAN DEFAULT false,
  last_seen TIMESTAMPTZ,
  is_verified BOOLEAN DEFAULT false,
  is_blocked BOOLEAN DEFAULT false,
  two_factor_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- COMPANIES TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  logo_url TEXT,
  description TEXT,
  website TEXT,
  industry TEXT,
  company_size TEXT CHECK (company_size IN ('1-10', '11-50', '51-200', '201-500', '501-1000', '1000+')),
  founded_year INTEGER,
  headquarters TEXT,
  location TEXT,
  owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- JOBS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  recruiter_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  responsibilities JSONB DEFAULT '[]',
  requirements JSONB DEFAULT '[]',
  benefits JSONB DEFAULT '[]',
  skills TEXT[] NOT NULL DEFAULT '{}',
  location TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT DEFAULT 'USD',
  experience_min INTEGER DEFAULT 0,
  experience_max INTEGER,
  job_type TEXT CHECK (job_type IN ('full_time', 'part_time', 'internship', 'contract', 'freelance')),
  work_type TEXT CHECK (work_type IN ('remote', 'hybrid', 'onsite')),
  num_openings INTEGER DEFAULT 1,
  posted_at TIMESTAMPTZ DEFAULT NOW(),
  deadline TIMESTAMPTZ,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'closed', 'draft', 'expired')),
  is_featured BOOLEAN DEFAULT false,
  is_urgent BOOLEAN DEFAULT false,
  application_count INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  ai_match_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- JOB APPLICATIONS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  applicant_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  recruiter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  resume_url TEXT,
  cover_letter TEXT,
  status TEXT DEFAULT 'applied' CHECK (status IN ('applied', 'under_review', 'shortlisted', 'interview_scheduled', 'selected', 'rejected', 'withdrawn')),
  notes TEXT,
  match_score INTEGER,
  applied_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(job_id, applicant_id)
);

-- ###########################################
-- CONVERSATIONS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_one UUID REFERENCES profiles(id) ON DELETE CASCADE,
  participant_two UUID REFERENCES profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(participant_one, participant_two)
);

-- ###########################################
-- MESSAGES TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'resume', 'voice')),
  file_url TEXT,
  is_read BOOLEAN DEFAULT false,
  is_edited BOOLEAN DEFAULT false,
  is_deleted BOOLEAN DEFAULT false,
  reactions JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- NOTIFICATIONS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('new_message', 'application_update', 'profile_view', 'interview_scheduled', 'job_match', 'job_alert', 'post_like', 'post_comment', 'new_follower')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- SAVED JOBS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS saved_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- ###########################################
-- INTERVIEWS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  candidate_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  recruiter_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  type TEXT CHECK (type IN ('phone', 'video', 'onsite', 'technical')),
  location TEXT,
  meeting_link TEXT,
  notes TEXT,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- SOCIAL POSTS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS social_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  images TEXT[] DEFAULT '{}',
  post_type TEXT DEFAULT 'update' CHECK (post_type IN ('update', 'announcement', 'success_story', 'discussion')),
  visibility TEXT DEFAULT 'public' CHECK (visibility IN ('public', 'followers')),
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- POST COMMENTS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE,
  author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  parent_id UUID REFERENCES post_comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- POST LIKES TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS post_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- ###########################################
-- USER FOLLOWS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS user_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  following_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(follower_id, following_id)
);

-- ###########################################
-- COMPANY FOLLOWS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS company_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, company_id)
);

-- ###########################################
-- PROFILE VIEWS TABLE (Analytics)
-- ###########################################
CREATE TABLE IF NOT EXISTS profile_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  viewer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  viewed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- JOB ANALYTICS TABLE
-- ###########################################
CREATE TABLE IF NOT EXISTS job_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  viewer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT CHECK (action IN ('view', 'apply_click', 'save', 'share')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ###########################################
-- INDEXES FOR BETTER QUERY PERFORMANCE
-- ###########################################
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_skills ON profiles USING GIN(skills);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_skills ON jobs USING GIN(skills);
CREATE INDEX IF NOT EXISTS idx_jobs_recruiter ON jobs(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_applications_applicant ON job_applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_applications_job ON job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_jobs_user ON saved_jobs(user_id);

-- ###########################################
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ###########################################

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_analytics ENABLE ROW LEVEL SECURITY;

-- ###########################################
-- PROFILES POLICIES
-- ###########################################
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can view public profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- ###########################################
-- COMPANIES POLICIES
-- ###########################################
CREATE POLICY "Anyone can view companies"
  ON companies FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Recruiters can create companies"
  ON companies FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'recruiter'));

CREATE POLICY "Company owners can update"
  ON companies FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- ###########################################
-- JOBS POLICIES
-- ###########################################
CREATE POLICY "Anyone can view active jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (status = 'active' OR recruiter_id = auth.uid());

CREATE POLICY "Recruiters can create jobs"
  ON jobs FOR INSERT
  TO authenticated
  WITH CHECK (
    recruiter_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'recruiter')
  );

CREATE POLICY "Recruiters can update own jobs"
  ON jobs FOR UPDATE
  TO authenticated
  USING (recruiter_id = auth.uid())
  WITH CHECK (recruiter_id = auth.uid());

CREATE POLICY "Recruiters can delete own jobs"
  ON jobs FOR DELETE
  TO authenticated
  USING (recruiter_id = auth.uid());

-- ###########################################
-- JOB APPLICATIONS POLICIES
-- ###########################################
CREATE POLICY "Applicants can view own applications"
  ON job_applications FOR SELECT
  TO authenticated
  USING (applicant_id = auth.uid() OR recruiter_id = auth.uid());

CREATE POLICY "Job seekers can apply"
  ON job_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    applicant_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'job_seeker')
  );

CREATE POLICY "Recruiters can update applications"
  ON job_applications FOR UPDATE
  TO authenticated
  USING (recruiter_id = auth.uid() OR applicant_id = auth.uid())
  WITH CHECK (recruiter_id = auth.uid() OR applicant_id = auth.uid());

-- ###########################################
-- CONVERSATIONS POLICIES
-- ###########################################
CREATE POLICY "Users can view own conversations"
  ON conversations FOR SELECT
  TO authenticated
  USING (participant_one = auth.uid() OR participant_two = auth.uid());

CREATE POLICY "Users can create conversations"
  ON conversations FOR INSERT
  TO authenticated
  WITH CHECK (participant_one = auth.uid() OR participant_two = auth.uid());

-- ###########################################
-- MESSAGES POLICIES
-- ###########################################
CREATE POLICY "Users can view messages in their conversations"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND (participant_one = auth.uid() OR participant_two = auth.uid())
    )
  );

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can update own messages"
  ON messages FOR UPDATE
  TO authenticated
  USING (sender_id = auth.uid())
  WITH CHECK (sender_id = auth.uid());

-- ###########################################
-- NOTIFICATIONS POLICIES
-- ###########################################
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ###########################################
-- SAVED JOBS POLICIES
-- ###########################################
CREATE POLICY "Users can view own saved jobs"
  ON saved_jobs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can save jobs"
  ON saved_jobs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can unsave jobs"
  ON saved_jobs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ###########################################
-- INTERVIEWS POLICIES
-- ###########################################
CREATE POLICY "Users can view relevant interviews"
  ON interviews FOR SELECT
  TO authenticated
  USING (candidate_id = auth.uid() OR recruiter_id = auth.uid());

CREATE POLICY "Recruiters can create interviews"
  ON interviews FOR INSERT
  TO authenticated
  WITH CHECK (recruiter_id = auth.uid());

CREATE POLICY "Participants can update interviews"
  ON interviews FOR UPDATE
  TO authenticated
  USING (candidate_id = auth.uid() OR recruiter_id = auth.uid())
  WITH CHECK (candidate_id = auth.uid() OR recruiter_id = auth.uid());

-- ###########################################
-- SOCIAL POSTS POLICIES
-- ###########################################
CREATE POLICY "Anyone can view public posts"
  ON social_posts FOR SELECT
  TO authenticated
  USING (visibility = 'public' OR author_id = auth.uid());

CREATE POLICY "Users can create posts"
  ON social_posts FOR INSERT
  TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Authors can update posts"
  ON social_posts FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Authors can delete posts"
  ON social_posts FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

-- ###########################################
-- POST COMMENTS POLICIES
-- ###########################################
CREATE POLICY "Anyone can view comments"
  ON post_comments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create comments"
  ON post_comments FOR INSERT
  TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Authors can delete comments"
  ON post_comments FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

-- ###########################################
-- POST LIKES POLICIES
-- ###########################################
CREATE POLICY "Anyone can view likes"
  ON post_likes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can like posts"
  ON post_likes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can unlike posts"
  ON post_likes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ###########################################
-- USER FOLLOWS POLICIES
-- ###########################################
CREATE POLICY "Anyone can view follows"
  ON user_follows FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can follow others"
  ON user_follows FOR INSERT
  TO authenticated
  WITH CHECK (follower_id = auth.uid());

CREATE POLICY "Users can unfollow others"
  ON user_follows FOR DELETE
  TO authenticated
  USING (follower_id = auth.uid());

-- ###########################################
-- COMPANY FOLLOWS POLICIES
-- ###########################################
CREATE POLICY "Anyone can view company follows"
  ON company_follows FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can follow companies"
  ON company_follows FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can unfollow companies"
  ON company_follows FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ###########################################
-- PROFILE VIEWS POLICIES
-- ###########################################
CREATE POLICY "Users can view own profile views"
  ON profile_views FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "System can record profile views"
  ON profile_views FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- ###########################################
-- JOB ANALYTICS POLICIES
-- ###########################################
CREATE POLICY "Recruiters can view own job analytics"
  ON job_analytics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs WHERE jobs.id = job_analytics.job_id AND jobs.recruiter_id = auth.uid()
    )
  );

CREATE POLICY "System can record analytics"
  ON job_analytics FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- ###########################################
-- FUNCTIONS
-- ###########################################

-- Function to update profile completion percentage
CREATE OR REPLACE FUNCTION update_profile_completion()
RETURNS TRIGGER AS $$
DECLARE
  completion INTEGER := 0;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Profile role cannot be changed after account creation';
  END IF;

  IF NEW.full_name IS NOT NULL AND NEW.full_name != '' THEN completion := completion + 15; END IF;
  IF NEW.avatar_url IS NOT NULL THEN completion := completion + 10; END IF;
  IF NEW.bio IS NOT NULL AND NEW.bio != '' THEN completion := completion + 10; END IF;
  IF NEW.location IS NOT NULL AND NEW.location != '' THEN completion := completion + 10; END IF;
  IF array_length(NEW.skills, 1) > 0 THEN completion := completion + 15; END IF;
  IF jsonb_array_length(NEW.experience) > 0 THEN completion := completion + 15; END IF;
  IF jsonb_array_length(NEW.education) > 0 THEN completion := completion + 10; END IF;
  IF NEW.resume_url IS NOT NULL THEN completion := completion + 10; END IF;
  IF NEW.linkedin_url IS NOT NULL OR NEW.github_url IS NOT NULL THEN completion := completion + 5; END IF;
  
  NEW.profile_completed := LEAST(completion, 100);
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for profile completion
CREATE TRIGGER trigger_update_profile_completion
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_completion();

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    COALESCE(NEW.raw_user_meta_data->>'role', 'job_seeker')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
