import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ArrowRight, Sparkles, MapPin, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { mapBackendApplication, mapBackendJob } from '../lib/mappers';
import { Job, JobApplication } from '../lib/types';

export default function DashboardPage() {
  const { profile } = useAuth();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      if (!profile) return;
      const [appRes, jobRes] = await Promise.all([
        apiRequest<any[]>(`/applications?applicantId=${profile.id}`),
        apiRequest<any[]>('/jobs?status=active'),
      ]);
      setApplications(appRes.map(mapBackendApplication).slice(0, 5));
      setJobs(jobRes.map(mapBackendJob).slice(0, 6));
      setLoading(false);
    };
    run().catch(() => setLoading(false));
  }, [profile]);

  if (loading) return <div className="p-8">Loading dashboard...</div>;

  return (
    <div className="min-h-screen bg-[#f6f7f9] p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <section className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-700 to-cyan-700 p-6 text-white shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-100">Job Seeker Workspace</p>
          <h1 className="mt-2 text-3xl font-bold">Welcome back, {profile?.full_name || 'User'}</h1>
          <p className="mt-2 text-sm text-teal-50">Track applications, discover fresh roles, and move faster in your job search.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/jobs" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50">Explore Jobs</Link>
            <Link to="/applications" className="rounded-lg border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">My Applications</Link>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 mt-6">
          <div className="bg-white rounded-xl border p-5">
            <p className="text-slate-500">Applications Sent</p>
            <p className="text-3xl font-bold text-slate-900">{applications.length}</p>
          </div>
          <div className="bg-white rounded-xl border p-5">
            <p className="text-slate-500">Active Openings</p>
            <p className="text-3xl font-bold text-slate-900">{jobs.length}</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mt-6">
          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Recent Applications</h2>
            {applications.length === 0 ? <p className="text-slate-500">No applications yet.</p> : (
              <div className="space-y-2">
                {applications.map((a) => (
                  <div key={a.id} className="flex items-center justify-between border rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 text-slate-800"><Briefcase className="w-4 h-4 text-teal-700" />{a.job?.title || 'Job'}</div>
                    <span className="text-xs font-medium capitalize rounded-full bg-slate-100 px-2 py-1 text-slate-600">{a.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><Sparkles className="w-4 h-4 text-teal-700" />Recommended Jobs</h2>
            <div className="space-y-2">
              {jobs.map((j) => (
                <Link to={`/jobs/${j.id}`} key={j.id} className="flex items-center justify-between border rounded-lg px-3 py-2 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{j.title}</p>
                    <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{j.company?.name || 'Company'}</span>
                      {j.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{j.location}</span>}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
