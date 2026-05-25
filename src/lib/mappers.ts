import { Job, JobApplication, Notification, Profile } from './types';

type BackendUser = {
  _id: string;
  fullName: string;
  email: string;
  role: 'job_seeker' | 'recruiter' | 'admin';
  avatarUrl?: string | null;
  bio?: string | null;
  phone?: string | null;
  location?: string | null;
  headline?: string | null;
  skills?: string[];
  achievements?: string[];
  experience?: any[];
  education?: any[];
  languages?: string[];
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  resumeUrl?: string | null;
  isVerified?: boolean;
  isBlocked?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type BackendCompany = {
  _id: string;
  name: string;
  logoUrl?: string | null;
  description?: string | null;
  website?: string | null;
  industry?: string | null;
  companySize?: string | null;
  foundedYear?: number | null;
  headquarters?: string | null;
  location?: string | null;
  isVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type BackendJob = {
  _id: string;
  title: string;
  companyId: BackendCompany | string;
  recruiterId: BackendUser | string;
  description: string;
  responsibilities?: string[];
  requirements?: string[];
  benefits?: string[];
  skills?: string[];
  location?: string | null;
  address?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  immediateJoiner?: boolean;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  experienceMin?: number;
  experienceMax?: number | null;
  jobType: Job['job_type'];
  workType: Job['work_type'];
  numOpenings?: number;
  deadline?: string | null;
  status: Job['status'];
  isFeatured?: boolean;
  isUrgent?: boolean;
  applicationCount?: number;
  viewCount?: number;
  aiMatchEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export function mapUserToProfile(user: BackendUser): Profile {
  const now = new Date().toISOString();
  return {
    id: user._id,
    email: user.email,
    full_name: user.fullName,
    role: user.role,
    avatar_url: user.avatarUrl ?? null,
    bio: user.headline || user.bio || null,
    phone: user.phone ?? null,
    location: user.location ?? null,
    website: null,
    linkedin_url: user.linkedinUrl ?? null,
    github_url: user.githubUrl ?? null,
    portfolio_url: user.portfolioUrl ?? null,
    skills: user.skills ?? [],
    achievements: user.achievements ?? [],
    experience: user.experience ?? [],
    education: user.education ?? [],
    languages: user.languages ?? [],
    preferred_salary_min: null,
    preferred_salary_max: null,
    preferred_location: null,
    work_type: null,
    resume_url: user.resumeUrl ?? null,
    profile_completed: 50,
    is_online: false,
    last_seen: null,
    is_verified: user.isVerified ?? false,
    is_blocked: user.isBlocked ?? false,
    two_factor_enabled: false,
    created_at: user.createdAt || now,
    updated_at: user.updatedAt || now,
  };
}

export function mapBackendJob(job: BackendJob): Job {
  const company = typeof job.companyId === 'string' ? undefined : job.companyId;
  const recruiter = typeof job.recruiterId === 'string' ? undefined : job.recruiterId;
  return {
    id: job._id,
    title: job.title,
    company_id: typeof job.companyId === 'string' ? job.companyId : job.companyId._id,
    company: company
      ? {
          id: company._id,
          name: company.name,
          logo_url: company.logoUrl ?? null,
          description: company.description ?? null,
          website: company.website ?? null,
          industry: company.industry ?? null,
          company_size: company.companySize ?? null,
          founded_year: company.foundedYear ?? null,
          headquarters: company.headquarters ?? null,
          location: company.location ?? null,
          owner_id: null,
          is_verified: company.isVerified ?? false,
          created_at: company.createdAt || new Date().toISOString(),
          updated_at: company.updatedAt || new Date().toISOString(),
        }
      : undefined,
    recruiter_id: typeof job.recruiterId === 'string' ? job.recruiterId : job.recruiterId._id,
    recruiter: recruiter ? mapUserToProfile(recruiter) : undefined,
    description: job.description,
    responsibilities: job.responsibilities ?? [],
    requirements: job.requirements ?? [],
    benefits: job.benefits ?? [],
    skills: job.skills ?? [],
    location: job.location ?? null,
    address: job.address ?? null,
    contact_email: job.contactEmail ?? null,
    contact_phone: job.contactPhone ?? null,
    immediate_joiner: job.immediateJoiner ?? false,
    salary_min: job.salaryMin ?? null,
    salary_max: job.salaryMax ?? null,
    salary_currency: job.salaryCurrency || 'INR',
    experience_min: job.experienceMin ?? 0,
    experience_max: job.experienceMax ?? null,
    job_type: job.jobType,
    work_type: job.workType,
    num_openings: job.numOpenings ?? 1,
    posted_at: job.createdAt || new Date().toISOString(),
    deadline: job.deadline ?? null,
    status: job.status,
    is_featured: job.isFeatured ?? false,
    is_urgent: job.isUrgent ?? false,
    application_count: job.applicationCount ?? 0,
    view_count: job.viewCount ?? 0,
    ai_match_enabled: job.aiMatchEnabled ?? true,
    created_at: job.createdAt || new Date().toISOString(),
    updated_at: job.updatedAt || new Date().toISOString(),
  };
}

export function mapBackendApplication(app: any): JobApplication {
  return {
    id: app._id,
    job_id: typeof app.jobId === 'string' ? app.jobId : app.jobId?._id,
    job: typeof app.jobId === 'string' ? undefined : (app.jobId ? mapBackendJob(app.jobId) : undefined),
    applicant_id: typeof app.applicantId === 'string' ? app.applicantId : app.applicantId?._id,
    applicant: typeof app.applicantId === 'string' ? undefined : (app.applicantId ? mapUserToProfile(app.applicantId) : undefined),
    recruiter_id: typeof app.recruiterId === 'string' ? app.recruiterId : app.recruiterId?._id,
    resume_url: app.resumeUrl ?? null,
    cover_letter: app.coverLetter ?? null,
    status: app.status,
    notes: app.notes ?? null,
    match_score: app.matchScore ?? null,
    applied_at: app.createdAt,
    updated_at: app.updatedAt,
  };
}

export function mapBackendNotification(notification: any): Notification {
  return {
    id: notification._id,
    user_id: typeof notification.userId === 'string' ? notification.userId : notification.userId?._id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    data: notification.data ?? {},
    is_read: notification.isRead ?? false,
    created_at: notification.createdAt,
  };
}
