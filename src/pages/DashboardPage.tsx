import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase, Job, JobApplication, Profile } from '../lib/supabase';
import {
  Briefcase,
  FileText,
  Calendar,
  Eye,
  Users,
  TrendingUp,
  CheckCircle,
  Clock,
  XCircle,
  ArrowRight,
  Bell,
  MessageSquare,
  Sparkles,
  MapPin,
  DollarSign,
  Building2,
  Star,
  BarChart3,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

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
      setRecommendedJobs((jobsRes.data || []).map(job => ({
        ...job,
        match_score: Math.floor(Math.random() * 20) + 80
      })));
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

  return (
    <div className="p-6 lg:p-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
          Welcome back, {profile?.full_name?.split(' ')[0] || 'there'}!
        </h1>
        <p className="text-slate-600 mt-1">
          Here's what's happening with your job search today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Jobs Applied', value: stats.appliedJobs, icon: Briefcase, color: 'bg-blue-500', trend: '+12%' },
          { label: 'Saved Jobs', value: stats.savedJobs, icon: FileText, color: 'bg-emerald-500', trend: '+5%' },
          { label: 'Interviews', value: stats.interviews, icon: Calendar, color: 'bg-purple-500', trend: '+2' },
          { label: 'Profile Views', value: stats.profileViews, icon: Eye, color: 'bg-amber-500', trend: '+28%' },
        ].map((stat, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl p-6 border border-slate-100 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full font-medium">
                {stat.trend}
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Applications */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">Recent Applications</h2>
              <Link
                to="/applications"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
              >
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {applications.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {applications.map((app) => {
                  const StatusIcon = getStatusIcon(app.status);
                  return (
                    <div key={app.id} className="p-6 hover:bg-slate-50 transition-colors">
                      <div className="flex items-start gap-4">
                        <img
                          src={app.job?.company?.logo_url || `https://ui-avatars.com/api/?name=${app.job?.company?.name}&background=e2e8f0&color=64748b`}
                          alt={app.job?.company?.name || 'Company'}
                          className="w-12 h-12 rounded-xl object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-slate-900 truncate">
                            {app.job?.title}
                          </h3>
                          <p className="text-sm text-slate-500">{app.job?.company?.name}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                              <StatusIcon className="w-3 h-3" />
                              {app.status.replace('_', ' ')}
                            </span>
                            {app.job?.location && (
                              <span className="text-xs text-slate-400 flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {app.job.location}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-slate-400">
                            {formatDistanceToNow(new Date(app.applied_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-12 text-center">
                <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">No applications yet</p>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 text-blue-600 font-medium mt-2"
                >
                  Start browsing jobs <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>

          {/* AI Assistant Card */}
          <div className="mt-6 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl p-6 text-white">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">AI Career Assistant</h3>
                <p className="text-white/80 text-sm mt-1">
                  Get personalized job recommendations, resume tips, and interview prep help.
                </p>
                <button className="mt-4 px-4 py-2 bg-white text-blue-600 rounded-lg font-medium text-sm hover:bg-blue-50 transition-colors">
                  Chat with AI Assistant
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Profile Completion */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">Profile Strength</h3>
              <span className="text-2xl font-bold text-blue-600">{profile?.profile_completed || 0}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 mb-4">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${profile?.profile_completed || 0}%` }}
              />
            </div>
            <ul className="space-y-3 text-sm">
              {[
                { label: 'Add your skills', done: profile?.skills?.length > 0 },
                { label: 'Upload resume', done: !!profile?.resume_url },
                { label: 'Add experience', done: (profile?.experience?.length || 0) > 0 },
                { label: 'Add education', done: (profile?.education?.length || 0) > 0 },
              ].map((item, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  {item.done ? (
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <div className="w-4 h-4 border-2 border-slate-200 rounded-full" />
                  )}
                  <span className={item.done ? 'text-slate-500 line-through' : 'text-slate-700'}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              to="/profile/edit"
              className="mt-4 block text-center py-2.5 bg-blue-50 text-blue-600 rounded-xl font-medium text-sm hover:bg-blue-100 transition-colors"
            >
              Complete Profile
            </Link>
          </div>

          {/* Recommended Jobs */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                AI Recommended
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {recommendedJobs.slice(0, 4).map((job) => (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className="block p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={job.company?.logo_url || `https://ui-avatars.com/api/?name=${job.company?.name}&background=e2e8f0&color=64748b`}
                      alt={job.company?.name || 'Company'}
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-slate-900 truncate">{job.title}</h4>
                      <p className="text-xs text-slate-500">{job.company?.name}</p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-3 h-3 text-emerald-500" />
                          <span className="text-xs text-slate-600">
                            ${((job.salary_min || 0) / 1000)}k - ${((job.salary_max || 0) / 1000)}k
                          </span>
                        </div>
                        <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-xs font-medium">
                          <Sparkles className="w-3 h-3" />
                          {job.match_score}% match
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <Link
              to="/jobs"
              className="block p-4 text-center text-sm text-blue-600 hover:bg-blue-50 font-medium"
            >
              View all jobs
            </Link>
          </div>

          {/* Upcoming Interview */}
          <div className="bg-purple-50 border border-purple-100 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">Upcoming Interview</h3>
                <p className="text-xs text-slate-500">Tomorrow at 10:00 AM</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-4">
              <p className="font-medium text-slate-900">Frontend Developer</p>
              <p className="text-sm text-slate-500">TechCorp Inc.</p>
            </div>
            <button className="mt-4 w-full py-2.5 bg-purple-500 text-white rounded-xl text-sm font-medium hover:bg-purple-600 transition-colors">
              Prepare for Interview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
