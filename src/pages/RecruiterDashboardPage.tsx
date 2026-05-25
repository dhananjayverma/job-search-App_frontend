import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase, Job, JobApplication, Company } from '../lib/supabase';
import {
  Briefcase,
  Users,
  Eye,
  TrendingUp,
  Plus,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Star,
  Building2,
  BarChart3,
  Settings,
  MoreVertical,
  Trash2,
  Edit2,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

export default function RecruiterDashboardPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    pendingReview: 0,
    interviews: 0,
    views: 0,
  });

  useEffect(() => {
    if (profile?.role === 'recruiter') {
      fetchDashboardData();
    }
  }, [profile]);

  const fetchDashboardData = async () => {
    if (!profile) return;

    try {
      // Fetch jobs
      const { data: jobsData } = await supabase
        .from('jobs')
        .select(`
          *,
          company:companies(name, logo_url)
        `)
        .eq('recruiter_id', profile.id)
        .order('created_at', { ascending: false });

      // Fetch applications
      const { data: appData } = await supabase
        .from('job_applications')
        .select(`
          *,
          job:jobs(title),
          applicant:profiles(full_name, avatar_url, skills)
        `)
        .eq('recruiter_id', profile.id)
        .order('applied_at', { ascending: false })
        .limit(10);

      // Fetch company
      const { data: companyData } = await supabase
        .from('companies')
        .select('*')
        .eq('owner_id', profile.id)
        .maybeSingle();

      const activeJobs = jobsData?.filter(j => j.status === 'active').length || 0;
      const pendingReview = appData?.filter(a => a.status === 'applied' || a.status === 'under_review').length || 0;

      setJobs(jobsData || []);
      setApplications((appData as JobApplication[]) || []);
      setCompany(companyData as Company);
      setStats({
        totalJobs: jobsData?.length || 0,
        activeJobs,
        totalApplications: appData?.length || 0,
        pendingReview,
        interviews: 0,
        views: jobsData?.reduce((sum, j) => sum + (j.view_count || 0), 0) || 0,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateJobStatus = async (jobId: string, status: string) => {
    await supabase
      .from('jobs')
      .update({ status })
      .eq('id', jobId);
    fetchDashboardData();
  };

  const deleteJob = async (jobId: string) => {
    if (confirm('Are you sure you want to delete this job?')) {
      await supabase
        .from('jobs')
        .delete()
        .eq('id', jobId);
      fetchDashboardData();
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      applied: 'bg-blue-100 text-blue-700',
      under_review: 'bg-amber-100 text-amber-700',
      shortlisted: 'bg-purple-100 text-purple-700',
      interview_scheduled: 'bg-emerald-100 text-emerald-700',
      selected: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">Recruiter Dashboard</h1>
            <p className="text-slate-600 mt-1">Manage your jobs and applications</p>
          </div>
          <Link
            to="/post-job"
            className="flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Post New Job
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
          {[
            { label: 'Total Jobs', value: stats.totalJobs, icon: Briefcase, color: 'bg-blue-500' },
            { label: 'Active Jobs', value: stats.activeJobs, icon: CheckCircle, color: 'bg-emerald-500' },
            { label: 'Applications', value: stats.totalApplications, icon: Users, color: 'bg-purple-500' },
            { label: 'Pending Review', value: stats.pendingReview, icon: Clock, color: 'bg-amber-500' },
            { label: 'Interviews', value: stats.interviews, icon: Calendar, color: 'bg-indigo-500' },
            { label: 'Total Views', value: stats.views, icon: Eye, color: 'bg-pink-500' },
          ].map((stat, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-6 border border-slate-100">
              <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center mb-4`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
              <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Jobs List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h2 className="text-lg font-semibold text-slate-900">Your Jobs</h2>
                <Link
                  to="/my-jobs"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  View all
                </Link>
              </div>

              {jobs.length === 0 ? (
                <div className="p-12 text-center">
                  <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 mb-4">You haven't posted any jobs yet</p>
                  <Link
                    to="/post-job"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600"
                  >
                    <Plus className="w-4 h-4" />
                    Post Your First Job
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {jobs.slice(0, 5).map((job) => (
                    <div key={job.id} className="p-6 hover:bg-slate-50">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <img
                            src={job.company?.logo_url || `https://ui-avatars.com/api/?name=${job.company?.name}&background=e2e8f0&color=64748b`}
                            alt={job.company?.name || 'Company'}
                            className="w-10 h-10 rounded-lg object-cover"
                          />
                          <div>
                            <h3 className="font-medium text-slate-900">{job.title}</h3>
                            <p className="text-sm text-slate-500">{job.location}</p>
                            <div className="flex items-center gap-3 mt-2 text-xs">
                              <span className="flex items-center gap-1 text-slate-500">
                                <Eye className="w-3 h-3" />
                                {job.view_count || 0} views
                              </span>
                              <span className="flex items-center gap-1 text-slate-500">
                                <Users className="w-3 h-3" />
                                {job.application_count || 0} applications
                              </span>
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                job.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                                job.status === 'draft' ? 'bg-slate-100 text-slate-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {job.status}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => navigate(`/edit-job/${job.id}`)}
                            className="p-2 hover:bg-slate-100 rounded-lg"
                          >
                            <Edit2 className="w-4 h-4 text-slate-600" />
                          </button>
                          <button
                            onClick={() => deleteJob(job.id)}
                            className="p-2 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Company */}
            {company ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-slate-900">Company</h2>
                  <Link to="/company" className="text-sm text-blue-600">Edit</Link>
                </div>
                <div className="flex items-center gap-4">
                  <img
                    src={company.logo_url || `https://ui-avatars.com/api/?name=${company.name}&background=3b82f6&color=fff`}
                    alt={company.name}
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                  <div>
                    <p className="font-semibold text-slate-900">{company.name}</p>
                    <p className="text-sm text-slate-500">{company.industry || 'Industry not set'}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center">
                <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 mb-4">Create your company profile</p>
                <Link
                  to="/company"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600"
                >
                  <Plus className="w-4 h-4" />
                  Create Company
                </Link>
              </div>
            )}

            {/* Recent Applications */}
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-lg font-semibold text-slate-900">Recent Applications</h2>
              </div>

              {applications.length === 0 ? (
                <div className="p-6 text-center">
                  <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">No applications yet</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {applications.slice(0, 5).map((app) => (
                    <div key={app.id} className="p-4 hover:bg-slate-50">
                      <div className="flex items-center gap-3">
                        <img
                          src={app.applicant?.avatar_url || `https://ui-avatars.com/api/?name=${app.applicant?.full_name}&background=e2e8f0&color=64748b`}
                          alt={app.applicant?.full_name || 'User'}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">
                            {app.applicant?.full_name}
                          </p>
                          <p className="text-xs text-slate-500">{app.job?.title}</p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(app.status)}`}>
                          {app.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Link
                to="/applicants"
                className="block p-4 text-center text-sm text-blue-600 hover:bg-blue-50 font-medium"
              >
                View all applicants
              </Link>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
              <div className="space-y-2">
                <Link
                  to="/applicants?status=under_review"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50"
                >
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">Review Applications</p>
                    <p className="text-xs text-slate-500">{stats.pendingReview} pending</p>
                  </div>
                </Link>
                <Link
                  to="/messages"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50"
                >
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">View Analytics</p>
                    <p className="text-xs text-slate-500">Job performance</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
