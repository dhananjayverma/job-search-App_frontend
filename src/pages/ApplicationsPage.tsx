import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { JobApplication } from '../lib/types';
import { apiRequest } from '../lib/api';
import { mapBackendApplication } from '../lib/mappers';
import {
  Briefcase,
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Star,
  MessageSquare,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const statusSteps = ['applied', 'under_review', 'shortlisted', 'interview_scheduled', 'selected', 'rejected'];

export default function ApplicationsPage() {
  const { profile } = useAuth();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    if (profile) {
      fetchApplications();
    }
  }, [profile, filter]);

  const fetchApplications = async () => {
    if (!profile) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({ applicantId: profile.id });
      if (filter !== 'all') params.set('status', filter);
      const data = await apiRequest<any[]>(`/applications?${params.toString()}`);
      setApplications(data.map(mapBackendApplication));
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; bgColor: string; icon: typeof Clock; label: string }> = {
      applied: { color: 'text-blue-600', bgColor: 'bg-blue-50', icon: Clock, label: 'Applied' },
      under_review: { color: 'text-amber-600', bgColor: 'bg-amber-50', icon: Eye, label: 'Under Review' },
      shortlisted: { color: 'text-purple-600', bgColor: 'bg-purple-50', icon: Star, label: 'Shortlisted' },
      interview_scheduled: { color: 'text-emerald-600', bgColor: 'bg-emerald-50', icon: Calendar, label: 'Interview' },
      selected: { color: 'text-green-600', bgColor: 'bg-green-50', icon: CheckCircle, label: 'Selected' },
      rejected: { color: 'text-red-600', bgColor: 'bg-red-50', icon: XCircle, label: 'Rejected' },
      withdrawn: { color: 'text-slate-600', bgColor: 'bg-slate-50', icon: XCircle, label: 'Withdrawn' },
    };
    return configs[status] || configs.applied;
  };

  const getProgressSteps = (status: string) => {
    const currentIndex = statusSteps.indexOf(status);
    return statusSteps.slice(0, 5).map((step, index) => ({
      step,
      completed: index < currentIndex || status === 'selected',
      current: step === status,
      rejected: status === 'rejected' && index === currentIndex,
    }));
  };

  const statusCounts = applications.reduce((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const withdrawApplication = async (applicationId: string) => {
    const ok = window.confirm('Withdraw this application?');
    if (!ok) return;
    await apiRequest(`/applications/${applicationId}`, {
      method: 'PATCH',
      body: { status: 'withdrawn' },
    });
    fetchApplications();
  };

  const deleteApplication = async (applicationId: string) => {
    const ok = window.confirm('Delete this application record?');
    if (!ok) return;
    await apiRequest(`/applications/${applicationId}`, { method: 'DELETE' });
    fetchApplications();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">My Applications</h1>
          <p className="text-slate-600 mt-1">Track and manage all your job applications</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <button
            onClick={() => setFilter('all')}
            className={`p-4 rounded-xl border transition-colors ${
              filter === 'all' ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <p className="text-2xl font-bold text-slate-900">{applications.length}</p>
            <p className="text-sm text-slate-500">Total</p>
          </button>
          {['applied', 'under_review', 'shortlisted', 'interview_scheduled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`p-4 rounded-xl border transition-colors ${
                filter === status ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-2xl font-bold text-slate-900">{statusCounts[status] || 0}</p>
              <p className="text-sm text-slate-500">{getStatusConfig(status).label}</p>
            </button>
          ))}
        </div>

        {/* Applications List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl p-6">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-slate-200 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 rounded w-1/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <Briefcase className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No applications found</h3>
            <p className="text-slate-500 mb-4">
              {filter !== 'all'
                ? `You don't have any ${filter.replace('_', ' ')} applications`
                : "You haven't applied to any jobs yet"}
            </p>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600"
            >
              Browse Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => {
              const statusConfig = getStatusConfig(app.status);
              const StatusIcon = statusConfig.icon;
              const progressSteps = getProgressSteps(app.status);

              return (
                <div
                  key={app.id}
                  className="bg-white rounded-2xl border border-slate-100 p-6 hover:shadow-lg transition-shadow"
                >
                  {/* Job Info */}
                  <div className="flex items-start gap-4 mb-6">
                    <img
                      src={app.job?.company?.logo_url || `https://ui-avatars.com/api/?name=${app.job?.company?.name}&background=e2e8f0&color=64748b`}
                      alt={app.job?.company?.name || 'Company'}
                      className="w-14 h-14 rounded-xl object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/jobs/${app.job?.id}`}
                        className="text-lg font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {app.job?.title}
                      </Link>
                      <p className="text-slate-600">{app.job?.company?.name}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-500">
                        {app.job?.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" /> {app.job.location}
                          </span>
                        )}
                        {app.job?.salary_min && app.job?.salary_max && (
                          <span className="flex items-center gap-1 text-emerald-600 font-medium">
                            ${(app.job.salary_min / 1000)}k - ${(app.job.salary_max / 1000)}k
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          Applied {formatDistanceToNow(new Date(app.applied_at), { addSuffix: true })}
                        </span>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusConfig.bgColor} ${statusConfig.color}`}>
                      <StatusIcon className="w-4 h-4" />
                      {statusConfig.label}
                    </span>
                  </div>

                  {/* Progress Steps */}
                  {app.status !== 'withdrawn' && (
                    <div className="border-t border-slate-100 pt-6">
                      <div className="flex items-center justify-between max-w-3xl mx-auto">
                        {progressSteps.map((step, index) => {
                          const stepConfig = getStatusConfig(step.step);
                          const StepIcon = stepConfig.icon;
                          return (
                            <div key={step.step} className="flex items-center">
                              <div className="flex flex-col items-center">
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                    step.completed
                                      ? 'bg-emerald-500 text-white'
                                      : step.rejected
                                      ? 'bg-red-500 text-white'
                                      : step.current
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-slate-200 text-slate-400'
                                  }`}
                                >
                                  <StepIcon className="w-5 h-5" />
                                </div>
                                <span className={`text-xs mt-2 ${
                                  step.completed || step.current ? 'text-slate-900 font-medium' : 'text-slate-400'
                                }`}>
                                  {stepConfig.label}
                                </span>
                              </div>
                              {index < progressSteps.length - 1 && (
                                <div
                                  className={`w-16 lg:w-24 h-1 mx-2 rounded ${
                                    step.completed ? 'bg-emerald-500' : 'bg-slate-200'
                                  }`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 mt-4">
                    <Link
                      to={`/jobs/${app.job?.id}`}
                      className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium"
                    >
                      View Job
                    </Link>
                    {app.status !== 'withdrawn' && app.status !== 'selected' && (
                      <button
                        onClick={() => withdrawApplication(app.id)}
                        className="px-4 py-2 bg-amber-50 text-amber-700 rounded-lg text-sm font-medium hover:bg-amber-100"
                      >
                        Withdraw
                      </button>
                    )}
                    <button
                      onClick={() => deleteApplication(app.id)}
                      className="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100"
                    >
                      Delete
                    </button>
                    <Link
                      to={`/messages?userId=${app.recruiter_id}`}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Message Recruiter
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
