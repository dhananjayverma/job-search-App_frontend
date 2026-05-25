import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase, Job, JobApplication } from '../lib/supabase';
import {
  Briefcase,
  FileText,
  Calendar,
  Eye,
  CheckCircle,
  Clock,
  XCircle,
  ArrowRight,
  Sparkles,
  MapPin,
  DollarSign,
  Star,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const getCompanyImage = (name?: string | null, logoUrl?: string | null) => {
  if (logoUrl?.startsWith('http')) return logoUrl;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Company')}&background=0f766e&color=fff`;
};

const handleCompanyImageError = (event: React.SyntheticEvent<HTMLImageElement>, name?: string | null) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Company')}&background=0f766e&color=fff`;
};

const formatSalary = (min?: number | null, max?: number | null) => {
  if (!min || !max) return 'Salary not listed';
  return `$${min / 1000}k - $${max / 1000}k`;
};

export default function DashboardPage() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    appliedJobs: 0,
    savedJobs: 0,
    interviews: 0,
    profileViews: 0,
  });
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [recommendedJobs, setRecommendedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      fetchDashboardData();
    }
  }, [profile]);

  const fetchDashboardData = async () => {
    if (!profile) return;

    try {
      const [appliedRes, savedRes, interviewsRes, viewsRes, applicationsRes, jobsRes] = await Promise.all([
        supabase.from('job_applications').select('id', { count: 'exact' }).eq('applicant_id', profile.id),
        supabase.from('saved_jobs').select('id', { count: 'exact' }).eq('user_id', profile.id),
        supabase.from('interviews').select('id', { count: 'exact' }).eq('candidate_id', profile.id).eq('status', 'scheduled'),
        supabase.from('profile_views').select('id', { count: 'exact' }).eq('profile_id', profile.id),
        supabase
          .from('job_applications')
          .select(`
            *,
            job:jobs(
              id, title, location, salary_min, salary_max,
              company:companies(name, logo_url)
            )
          `)
          .eq('applicant_id', profile.id)
          .order('applied_at', { ascending: false })
          .limit(5),
        supabase
          .from('jobs')
          .select(`
            *,
            company:companies(name, logo_url)
          `)
          .eq('status', 'active')
          .order('posted_at', { ascending: false })
          .limit(6),
      ]);

      setStats({
        appliedJobs: appliedRes.count || 0,
        savedJobs: savedRes.count || 0,
        interviews: interviewsRes.count || 0,
        profileViews: viewsRes.count || 0,
      });

      setApplications(applicationsRes.data || []);
      setRecommendedJobs(jobsRes.data || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      applied: 'bg-blue-100 text-blue-700',
      under_review: 'bg-yellow-100 text-yellow-700',
      shortlisted: 'bg-purple-100 text-purple-700',
      interview_scheduled: 'bg-emerald-100 text-emerald-700',
      selected: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      withdrawn: 'bg-slate-100 text-slate-700',
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  };

  const getStatusIcon = (status: string) => {
    const icons: Record<string, typeof Clock> = {
      applied: Clock,
      under_review: Eye,
      shortlisted: Star,
      interview_scheduled: Calendar,
      selected: CheckCircle,
      rejected: XCircle,
      withdrawn: XCircle,
    };
    return icons[status] || Clock;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const profileCompletion = profile?.profile_completed || 0;
  const firstName = profile?.full_name?.split(' ')[0] || 'there';

  return (
    <div className="dashboard-page min-h-[calc(100vh-4rem)] bg-[#f6f7f9] p-4 lg:p-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(360px,0.75fr)]">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Dashboard</p>
              <h1 className="mt-2 text-2xl font-bold text-slate-950">Welcome back, {firstName}</h1>
              <p className="mt-1 text-sm text-slate-500">Keep your profile fresh and track every application from one place.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/jobs" className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                Browse Jobs <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/profile" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Improve Profile
              </Link>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Applications', value: stats.appliedJobs, icon: Briefcase, color: 'bg-teal-700', note: 'Total sent' },
              { label: 'Saved jobs', value: stats.savedJobs, icon: FileText, color: 'bg-emerald-600', note: 'For later' },
              { label: 'Interviews', value: stats.interviews, icon: Calendar, color: 'bg-amber-500', note: 'Scheduled' },
              { label: 'Profile views', value: stats.profileViews, icon: Eye, color: 'bg-slate-900', note: 'Recruiter visits' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>
                    <stat.icon className="h-4.5 w-4.5 text-white" />
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500">{stat.note}</span>
                </div>
                <p className="mt-4 text-3xl font-bold text-slate-950">{stat.value}</p>
                <p className="mt-1 text-sm font-medium text-slate-600">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-teal-200 bg-teal-700 p-5 text-white shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">AI Career Assistant</h2>
              <p className="mt-1 text-sm leading-6 text-teal-50">Get recommendations, resume tips, and interview prep based on your profile.</p>
              <button className="mt-4 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50">
                Chat with Assistant
              </button>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(360px,0.75fr)]">
        <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-950">Recent Applications</h2>
              <p className="text-sm text-slate-500">Latest movement in your job pipeline.</p>
            </div>
            <Link to="/applications" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {applications.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {applications.map((app) => {
                const StatusIcon = getStatusIcon(app.status);
                return (
                  <div key={app.id} className="p-5 transition-colors hover:bg-slate-50">
                    <div className="flex items-start gap-4">
                      <img
                        src={getCompanyImage(app.job?.company?.name, app.job?.company?.logo_url)}
                        alt={app.job?.company?.name || 'Company'}
                        onError={(event) => handleCompanyImageError(event, app.job?.company?.name)}
                        className="h-11 w-11 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-slate-950">{app.job?.title}</h3>
                        <p className="text-sm text-slate-500">{app.job?.company?.name}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${getStatusColor(app.status)}`}>
                            <StatusIcon className="h-3 w-3" />
                            {app.status.replace('_', ' ')}
                          </span>
                          {app.job?.location && (
                            <span className="flex items-center gap-1 text-xs text-slate-400">
                              <MapPin className="h-3 w-3" />
                              {app.job.location}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="hidden text-xs text-slate-400 sm:block">
                        {formatDistanceToNow(new Date(app.applied_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid min-h-[280px] place-items-center px-5 py-10 text-center">
              <div>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100">
                  <Briefcase className="h-7 w-7 text-slate-400" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-950">No applications yet</h3>
                <p className="mt-1 text-sm text-slate-500">Start applying and your progress will show here.</p>
                <Link to="/jobs" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                  Browse jobs <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </section>

        <aside className="grid gap-4">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-950">Profile Strength</h2>
              <span className="text-2xl font-bold text-teal-700">{profileCompletion}%</span>
            </div>
            <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100">
              <div className="h-2.5 rounded-full bg-teal-700 transition-all duration-500" style={{ width: `${profileCompletion}%` }} />
            </div>
            <ul className="mt-4 grid gap-3 text-sm">
              {[
                { label: 'Add your skills', done: (profile?.skills?.length || 0) > 0 },
                { label: 'Upload resume', done: !!profile?.resume_url },
                { label: 'Add experience', done: (profile?.experience?.length || 0) > 0 },
                { label: 'Add education', done: (profile?.education?.length || 0) > 0 },
              ].map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  {item.done ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <div className="h-4 w-4 rounded-full border-2 border-slate-200" />}
                  <span className={item.done ? 'text-slate-400 line-through' : 'text-slate-700'}>{item.label}</span>
                </li>
              ))}
            </ul>
            <Link to="/profile" className="mt-5 block rounded-lg bg-teal-50 py-2.5 text-center text-sm font-semibold text-teal-800 hover:bg-teal-100">
              Complete Profile
            </Link>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Latest Jobs
              </h2>
              <Link to="/jobs" className="text-sm font-semibold text-teal-700">All</Link>
            </div>
            {recommendedJobs.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {recommendedJobs.slice(0, 4).map((job) => (
                <Link key={job.id} to={`/jobs/${job.id}`} className="block p-4 transition-colors hover:bg-slate-50">
                  <div className="flex items-start gap-3">
                    <img
                      src={getCompanyImage(job.company?.name, job.company?.logo_url)}
                      alt={job.company?.name || 'Company'}
                      onError={(event) => handleCompanyImageError(event, job.company?.name)}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-semibold text-slate-950">{job.title || 'Untitled role'}</h4>
                      <p className="truncate text-xs text-slate-500">{job.company?.name || 'Company not listed'}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 text-xs text-slate-600">
                          <DollarSign className="h-3 w-3 text-emerald-500" />
                          {formatSalary(job.salary_min, job.salary_max)}
                        </span>
                        {job.work_type && (
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700">
                            {job.work_type}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center">
                <Briefcase className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                <p className="text-sm font-medium text-slate-700">No jobs posted yet</p>
                <p className="mt-1 text-xs text-slate-500">Recruiter-posted active jobs will appear here.</p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
