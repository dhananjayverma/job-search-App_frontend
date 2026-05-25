import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MapPin, Building2, Briefcase, Search, IndianRupee, Sparkles, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { mapBackendJob } from '../lib/mappers';
import { Job } from '../lib/types';
import { formatDistanceToNow } from 'date-fns';

const jobTypes = ['full_time', 'part_time', 'internship', 'contract', 'freelance'];
const workTypes = ['remote', 'hybrid', 'onsite'];

export default function JobsPage() {
  const { profile } = useAuth();
  const locationPath = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    location: searchParams.get('location') || '',
    jobType: searchParams.get('jobType') || '',
    workType: searchParams.get('workType') || '',
  });

  const fetchJobs = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.location) params.set('location', filters.location);
    if (filters.jobType) params.set('jobType', filters.jobType);
    if (filters.workType) params.set('workType', filters.workType);
    if (locationPath.pathname === '/my-jobs' && profile?.id) {
      params.set('recruiterId', profile.id);
      params.set('status', 'all');
    }

    const data = await apiRequest<any[]>(`/jobs?${params.toString()}`);
    setJobs(data.map(mapBackendJob));
    setLoading(false);
  };

  useEffect(() => {
    fetchJobs();
  }, [filters, locationPath.pathname, profile?.id]);

  const setFilterValue = (key: keyof typeof filters, value: string) => {
    const updated = { ...filters, [key]: value };
    setFilters(updated);
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Job Discovery</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{locationPath.pathname === '/my-jobs' ? 'Manage Posted Jobs' : 'Find Your Next Opportunity'}</h1>
          <p className="mt-1 text-sm text-slate-500">Modern card-based job feed with clean filters and fast search.</p>

          <div className="mt-5 grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm" value={filters.search} onChange={(e) => setFilterValue('search', e.target.value)} placeholder="Search title, skill, keyword" />
            </div>
            <input className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm" value={filters.location} onChange={(e) => setFilterValue('location', e.target.value)} placeholder="Location" />
            <select className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm" value={filters.jobType} onChange={(e) => setFilterValue('jobType', e.target.value)}>
              <option value="">All Types</option>
              {jobTypes.map((j) => <option key={j} value={j}>{j.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-4">
            <select className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm" value={filters.workType} onChange={(e) => setFilterValue('workType', e.target.value)}>
              <option value="">All Work Modes</option>
              {workTypes.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-600">Total jobs: <span className="font-semibold text-slate-900">{jobs.length}</span></div>
          </div>
        </section>

        <section className="mt-6">
          {loading ? (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-48 bg-white border rounded-2xl animate-pulse" />)}
            </div>
          ) : jobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">No jobs found for selected filters.</div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {jobs.map((job) => (
                <Link key={job.id} to={`/jobs/${job.id}`} className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900 group-hover:text-teal-700">{job.title}</h3>
                      <p className="text-sm text-slate-500 mt-1 inline-flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{job.company?.name || 'Company'}</p>
                    </div>
                    {job.match_score && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-700"><Sparkles className="w-3 h-3" />{job.match_score}%</span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                    {job.location && <p className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{job.location}</p>}
                    <p className="inline-flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" />{job.job_type.replace('_', ' ')} · {job.work_type}</p>
                    <p className="inline-flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5" />Experience: {job.experience_min} - {job.experience_max ?? 'Any'} yrs</p>
                    {job.salary_min && job.salary_max && (
                      <p className="inline-flex items-center gap-1 text-emerald-700 font-medium"><IndianRupee className="w-3.5 h-3.5" />{job.salary_min.toLocaleString()} - {job.salary_max.toLocaleString()}</p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                    <span>{job.application_count || 0} applications</span>
                    <span>Posted {formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
