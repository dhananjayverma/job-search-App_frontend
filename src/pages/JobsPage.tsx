import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase, Job } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  MapPin,
  DollarSign,
  Briefcase,
  Clock,
  Building2,
  Filter,
  Bookmark,
  BookmarkCheck,
  Share2,
  X,
  Sparkles,
  Zap,
  Users,
  Eye,
  Mic,
  MicOff,
  Check,
  Linkedin,
  Twitter,
  Copy,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const jobTypes = ['full_time', 'part_time', 'internship', 'contract', 'freelance'];
const workTypes = ['remote', 'hybrid', 'onsite'];

const getCompanyImage = (name?: string | null, logoUrl?: string | null) => {
  if (logoUrl?.startsWith('http')) return logoUrl;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Company')}&background=0f766e&color=fff&size=128`;
};

const handleCompanyImageError = (event: React.SyntheticEvent<HTMLImageElement>, name?: string | null) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Company')}&background=0f766e&color=fff&size=128`;
};

interface ShareModalProps {
  job: Job;
  onClose: () => void;
}

function ShareModal({ job, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}/jobs/${job.id}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = (platform: string) => {
    const text = `Check out this job: ${job.title} at ${job.company?.name}`;
    const urls: Record<string, string> = {
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
    };
    window.open(urls[platform], '_blank', 'width=600,height=400');
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-slate-900">Share this Job</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => handleShare('linkedin')}
            className="flex-1 flex flex-col items-center gap-2 py-4 bg-[#0077B5]/10 hover:bg-[#0077B5]/20 text-[#0077B5] rounded-2xl transition-colors"
          >
            <Linkedin className="w-6 h-6" />
            <span className="text-sm font-medium">LinkedIn</span>
          </button>
          <button
            onClick={() => handleShare('twitter')}
            className="flex-1 flex flex-col items-center gap-2 py-4 bg-[#1DA1F2]/10 hover:bg-[#1DA1F2]/20 text-[#1DA1F2] rounded-2xl transition-colors"
          >
            <Twitter className="w-6 h-6" />
            <span className="text-sm font-medium">Twitter</span>
          </button>
        </div>

        <div className="relative">
          <input
            type="text"
            value={shareUrl}
            readOnly
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl pr-24 text-sm"
          />
          <button
            onClick={handleCopy}
            className={`absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              copied ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white hover:bg-blue-600'
            }`}
          >
            {copied ? <Check className="w-4 h-4" /> : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function JobsPage() {
  const { profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedJobs, setSavedJobs] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [shareJob, setShareJob] = useState<Job | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    location: searchParams.get('location') || '',
    jobType: searchParams.get('jobType') || '',
    workType: searchParams.get('workType') || '',
    salary_min: searchParams.get('salary_min') || '',
    date_posted: searchParams.get('date_posted') || '',
    freshers_only: searchParams.get('freshers_only') === 'true',
  });

  useEffect(() => {
    fetchJobs();
    if (profile) fetchSavedJobs();
  }, [filters, profile]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('jobs')
        .select(`*, company:companies(name, logo_url, industry, company_size, is_verified)`)
        .eq('status', 'active')
        .order('is_featured', { ascending: false })
        .order('is_urgent', { ascending: false })
        .order('posted_at', { ascending: false });

      if (filters.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }
      if (filters.location) {
        query = query.ilike('location', `%${filters.location}%`);
      }
      if (filters.jobType) {
        query = query.eq('job_type', filters.jobType);
      }
      if (filters.workType) {
        query = query.eq('work_type', filters.workType);
      }
      if (filters.salary_min) {
        query = query.gte('salary_max', parseInt(filters.salary_min) * 1000);
      }
      if (filters.freshers_only) {
        query = query.lte('experience_min', 1);
      }
      if (filters.date_posted) {
        const days = parseInt(filters.date_posted);
        const date = new Date();
        date.setDate(date.getDate() - days);
        query = query.gte('posted_at', date.toISOString());
      }

      const { data, error } = await query.limit(50);

      if (error) {
        console.error('Error fetching jobs:', error);
      } else if (data) {
        setJobs(data.map((job) => ({
          ...job,
          match_score: profile?.skills?.length ? calculateMatchScore(profile.skills, job.skills || []) : undefined
        })));
      }
    } catch (err) {
      console.error('Exception fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateMatchScore = (userSkills: string[], jobSkills: string[]) => {
    const userSkillsLower = userSkills.map(s => s.toLowerCase());
    const matchCount = jobSkills.filter(skill =>
      userSkillsLower.some(us => us.includes(skill.toLowerCase()) || skill.toLowerCase().includes(us))
    ).length;
    return Math.min(95, Math.round((matchCount / Math.max(jobSkills.length, 1)) * 100) + 50);
  };

  const fetchSavedJobs = async () => {
    if (!profile) return;
    const { data } = await supabase.from('saved_jobs').select('job_id').eq('user_id', profile.id);
    setSavedJobs(data?.map(s => s.job_id) || []);
  };

  const toggleSaveJob = async (jobId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!profile) return;

    const isSaved = savedJobs.includes(jobId);
    if (isSaved) {
      await supabase.from('saved_jobs').delete().eq('user_id', profile.id).eq('job_id', jobId);
      setSavedJobs(savedJobs.filter(id => id !== jobId));
    } else {
      await supabase.from('saved_jobs').insert({ user_id: profile.id, job_id: jobId });
      setSavedJobs([...savedJobs, jobId]);
    }
  };

  const startVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice search not supported');
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      handleFilterChange('search', transcript);
    };
    recognition.start();
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value });
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setFilters({ search: '', location: '', jobType: '', workType: '', salary_min: '', date_posted: '', freshers_only: false });
    setSearchParams({});
  };

  const hasActiveFilters = Object.entries(filters).some(([key, value]) => key === 'freshers_only' ? value : value);
  const activeFilterCount = Object.entries(filters).filter(([key, value]) => key === 'freshers_only' ? value : value).length;

  return (
    <div className="jobs-page min-h-screen bg-[#f6f7f9]">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Jobs</p>
              <h1 className="mt-2 text-2xl font-bold text-slate-950 sm:text-3xl">Find the right role</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">
                Search active openings with filters that stay out of your way.
              </p>
            </div>
            <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-center">
              <div className="px-4 py-3">
                <p className="text-lg font-bold text-slate-950">{jobs.length}</p>
                <p className="text-xs text-slate-500">Open jobs</p>
              </div>
              <div className="border-x border-slate-200 px-4 py-3">
                <p className="text-lg font-bold text-slate-950">{savedJobs.length}</p>
                <p className="text-xs text-slate-500">Saved</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-lg font-bold text-slate-950">{activeFilterCount}</p>
                <p className="text-xs text-slate-500">Filters</p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="grid gap-3 lg:grid-cols-[1fr_280px_auto]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Job title, keyword, or company"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900"
                />
                <button
                  onClick={startVoiceSearch}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 transition-colors ${isListening ? 'bg-red-50 text-red-600' : 'text-slate-400 hover:bg-slate-100 hover:text-teal-700'}`}
                  aria-label="Voice search"
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              </div>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Location"
                  value={filters.location}
                  onChange={(e) => handleFilterChange('location', e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
                  showFilters || hasActiveFilters
                    ? 'bg-teal-700 text-white hover:bg-teal-800'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Filter className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs text-slate-950">{activeFilterCount}</span>
                )}
              </button>
            </div>

            {showFilters && (
              <div className="mt-3 border-t border-slate-200 pt-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="space-y-1.5 text-sm font-medium text-slate-700">
                    <span>Job type</span>
                    <select value={filters.jobType} onChange={(e) => handleFilterChange('jobType', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                      <option value="">All types</option>
                      {jobTypes.map(type => <option key={type} value={type}>{type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1.5 text-sm font-medium text-slate-700">
                    <span>Work mode</span>
                    <select value={filters.workType} onChange={(e) => handleFilterChange('workType', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                      <option value="">Any mode</option>
                      {workTypes.map(type => <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1.5 text-sm font-medium text-slate-700">
                    <span>Salary</span>
                    <select value={filters.salary_min} onChange={(e) => handleFilterChange('salary_min', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                      <option value="">Any salary</option>
                      {[50, 75, 100, 125, 150, 200].map(s => <option key={s} value={s}>${s}k+</option>)}
                    </select>
                  </label>
                  <label className="space-y-1.5 text-sm font-medium text-slate-700">
                    <span>Date posted</span>
                    <select value={filters.date_posted} onChange={(e) => handleFilterChange('date_posted', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                      <option value="">Any time</option>
                      <option value="1">Last 24 hours</option>
                      <option value="7">Last 7 days</option>
                      <option value="14">Last 14 days</option>
                      <option value="30">Last 30 days</option>
                    </select>
                  </label>
                </div>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={filters.freshers_only}
                      onChange={(e) => handleFilterChange('freshers_only', e.target.checked ? 'true' : '')}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    Freshers only
                  </label>
                  <button onClick={clearFilters} className="text-left text-sm font-semibold text-teal-700 hover:text-teal-800">
                    Clear all filters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-950">{loading ? 'Searching jobs' : `${jobs.length} jobs found`}</h2>
            {hasActiveFilters && (
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(filters).map(([key, value]) => {
                  if (!value) return null;
                  return (
                    <span key={key} className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800">
                      {key === 'freshers_only' ? 'Freshers only' : value}
                      <button onClick={() => handleFilterChange(key, '')} aria-label={`Remove ${key} filter`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-slate-200 bg-white p-1">
              {(['grid', 'list'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${viewMode === mode ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <select className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700">
              <option>Most relevant</option>
              <option>Most recent</option>
              <option>Highest salary</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className={`grid gap-4 ${viewMode === 'grid' ? 'lg:grid-cols-2' : ''}`}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="animate-pulse rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex gap-4">
                  <div className="h-12 w-12 rounded-lg bg-slate-200" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 w-1/3 rounded bg-slate-200" />
                    <div className="h-3 w-1/2 rounded bg-slate-200" />
                    <div className="h-3 w-2/3 rounded bg-slate-200" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white py-16 text-center">
            <Briefcase className="mx-auto mb-4 h-10 w-10 text-slate-300" />
            <h3 className="text-lg font-semibold text-slate-950">No jobs found</h3>
            <p className="mt-1 text-sm text-slate-500">Try adjusting your search or filters.</p>
            <button onClick={clearFilters} className="mt-5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
              Clear filters
            </button>
          </div>
        ) : (
          <div className={`grid gap-4 ${viewMode === 'grid' ? 'lg:grid-cols-2' : ''}`}>
            {jobs.map((job) => (
              <Link
                key={job.id}
                to={`/jobs/${job.id}`}
                className="group rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-teal-300 hover:bg-teal-50/20"
              >
                <div className="flex gap-4">
                  <img
                    src={getCompanyImage(job.company?.name, job.company?.logo_url)}
                    alt={job.company?.name || 'Company'}
                    onError={(event) => handleCompanyImageError(event, job.company?.name)}
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-slate-950 group-hover:text-teal-800">{job.title}</h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                          <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{job.company?.name}</span>
                          {job.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>}
                          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={(e) => toggleSaveJob(job.id, e)}
                          className={`rounded-lg border p-2 ${savedJobs.includes(job.id) ? 'border-teal-200 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-400 hover:bg-slate-100'}`}
                          aria-label="Save job"
                        >
                          {savedJobs.includes(job.id) ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                        </button>
                        <button
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShareJob(job); }}
                          className="rounded-lg border border-slate-200 p-2 text-slate-400 hover:bg-slate-100"
                          aria-label="Share job"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {job.salary_min && job.salary_max && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <DollarSign className="h-3.5 w-3.5" />
                          ${(job.salary_min / 1000)}k - ${(job.salary_max / 1000)}k
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {job.work_type.charAt(0).toUpperCase() + job.work_type.slice(1)}
                      </span>
                      {job.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                          <Zap className="h-3 w-3" /> Featured
                        </span>
                      )}
                      {job.is_urgent && (
                        <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Urgent</span>
                      )}
                      {job.match_score && job.match_score > 70 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                          <Sparkles className="h-3 w-3" /> {job.match_score}% match
                        </span>
                      )}
                    </div>

                    {job.skills && job.skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {job.skills.slice(0, 5).map((skill, i) => (
                          <span key={i} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600">
                            {skill}
                          </span>
                        ))}
                        {job.skills.length > 5 && <span className="px-2 py-1 text-xs text-slate-400">+{job.skills.length - 5}</span>}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      {job.application_count > 0 && <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{job.application_count} applicants</span>}
                      {job.view_count > 0 && <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{job.view_count} views</span>}
                      {job.company?.is_verified && <span className="inline-flex items-center gap-1 text-teal-700"><Check className="h-3.5 w-3.5" />Verified company</span>}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {shareJob && <ShareModal job={shareJob} onClose={() => setShareJob(null)} />}
    </div>
  );
}
