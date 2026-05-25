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

const COMPANY_IMAGES = {
  'TechCorp': 'https://images.pexels.com/photos/3184299/pexels-photo-3184299.jpeg?auto=compress&cs=tinysrgb&w=400',
  'StartupXYZ': 'https://images.pexels.com/photos/3182812/pexels-photo-3182812.jpeg?auto=compress&cs=tinysrgb&w=400',
  'DesignStudio': 'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&w=400',
  'DataDriven': 'https://images.pexels.com/photos/1181467/pexels-photo-1181467.jpeg?auto=compress&cs=tinysrgb&w=400',
  'CloudFirst': 'https://images.pexels.com/photos/1181290/pexels-photo-1181290.jpeg?auto=compress&cs=tinysrgb&w=400',
};

const jobTypes = ['full_time', 'part_time', 'internship', 'contract', 'freelance'];
const workTypes = ['remote', 'hybrid', 'onsite'];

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
        setJobs(data.map(job => ({
          ...job,
          match_score: profile?.skills?.length ? calculateMatchScore(profile.skills, job.skills) : undefined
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Hero Search Section */}
      <div className="relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700">
          <div className="absolute inset-0 opacity-10" style={{
            backgroundImage: 'radial-gradient(circle at 4px 4px, white 1px, transparent 0)',
            backgroundSize: '32px 32px'
          }} />
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-400/30 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-400/30 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="text-center mb-10">
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              Find Your Dream Job Today
            </h1>
            <p className="text-xl text-blue-100 max-w-2xl mx-auto">
              Discover {jobs.length || 'thousands of'} opportunities from top companies worldwide
            </p>
          </div>

          {/* Search Box */}
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl shadow-2xl p-3 flex flex-col md:flex-row gap-3">
              {/* Search Input */}
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Job title, keywords, or company"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="w-full pl-12 pr-12 py-4 text-slate-900 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50"
                />
                <button
                  onClick={startVoiceSearch}
                  className={`absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full transition-colors ${isListening ? 'bg-red-100 text-red-500' : 'text-slate-400 hover:text-blue-500'}`}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              </div>

              {/* Location Input */}
              <div className="relative md:w-64">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Location"
                  value={filters.location}
                  onChange={(e) => handleFilterChange('location', e.target.value)}
                  className="w-full pl-12 pr-4 py-4 text-slate-900 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50"
                />
              </div>

              {/* Filter Button */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-medium transition-all ${
                  showFilters || hasActiveFilters
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Filter className="w-5 h-5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="ml-1 w-6 h-6 bg-white text-blue-600 rounded-full text-sm font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Expanded Filters */}
            {showFilters && (
              <div className="bg-white rounded-2xl shadow-xl mt-4 p-6 animate-slide-down">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Job Type</label>
                    <select
                      value={filters.jobType}
                      onChange={(e) => handleFilterChange('jobType', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="">All Types</option>
                      {jobTypes.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Work Type</label>
                    <select
                      value={filters.workType}
                      onChange={(e) => handleFilterChange('workType', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="">All</option>
                      {workTypes.map(type => (
                        <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Min Salary ($k)</label>
                    <select
                      value={filters.salary_min}
                      onChange={(e) => handleFilterChange('salary_min', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="">Any</option>
                      {[50, 75, 100, 125, 150, 200].map(s => <option key={s} value={s}>${s}k+</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Date Posted</label>
                    <select
                      value={filters.date_posted}
                      onChange={(e) => handleFilterChange('date_posted', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="">Any time</option>
                      <option value="1">Last 24 hours</option>
                      <option value="7">Last 7 days</option>
                      <option value="14">Last 14 days</option>
                      <option value="30">Last 30 days</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.freshers_only}
                      onChange={(e) => handleFilterChange('freshers_only', e.target.checked ? 'true' : '')}
                      className="w-5 h-5 rounded border-slate-300 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-slate-700">Freshers Only</span>
                  </label>
                  <button onClick={clearFilters} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                    Clear all filters
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="flex justify-center gap-8 mt-10 text-white/90">
            <div className="text-center">
              <div className="text-3xl font-bold">{jobs.length || '6'}</div>
              <div className="text-sm text-blue-200">Active Jobs</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">500+</div>
              <div className="text-sm text-blue-200">Companies</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">10k+</div>
              <div className="text-sm text-blue-200">Candidates</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Results Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {loading ? 'Searching...' : `${jobs.length} Jobs Found`}
            </h2>
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {Object.entries(filters).map(([key, value]) => {
                  if (!value) return null;
                  return (
                    <span key={key} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                      {key === 'freshers_only' ? 'Freshers Only' : value}
                      <button onClick={() => handleFilterChange(key, '')} className="hover:text-blue-900">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">Sort by:</span>
            <select className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:outline-none">
              <option>Most Relevant</option>
              <option>Most Recent</option>
              <option>Highest Salary</option>
            </select>
          </div>
        </div>

        {/* Job Listings */}
        {loading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="animate-pulse bg-white rounded-2xl p-6 border border-slate-100">
                <div className="flex gap-4">
                  <div className="w-16 h-16 bg-slate-200 rounded-xl" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 bg-slate-200 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                    <div className="h-3 bg-slate-200 rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Briefcase className="w-12 h-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No jobs found</h3>
            <p className="text-slate-500 mb-6">Try adjusting your search or filters</p>
            <button onClick={clearFilters} className="btn-primary">
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6 stagger-children">
            {jobs.map((job) => (
              <Link
                key={job.id}
                to={`/jobs/${job.id}`}
                className="group bg-white rounded-2xl border border-slate-100 p-6 hover:shadow-xl hover:border-slate-200 transition-all duration-300 relative overflow-hidden"
              >
                {/* Featured/Urgent Badges */}
                {(job.is_featured || job.is_urgent) && (
                  <div className="absolute top-0 right-0 flex gap-1">
                    {job.is_featured && (
                      <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-bl-xl rounded-tr-2xl flex items-center gap-1">
                        <Zap className="w-3 h-3" /> Featured
                      </span>
                    )}
                  </div>
                )}

                <div className="flex gap-5">
                  {/* Company Logo */}
                  <div className="relative shrink-0">
                    <img
                      src={COMPANY_IMAGES[job.company?.name as keyof typeof COMPANY_IMAGES] || job.company?.logo_url || `https://ui-avatars.com/api/?name=${job.company?.name}&background=3b82f6&color=fff&size=128`}
                      alt={job.company?.name || 'Company'}
                      className="w-16 h-16 rounded-xl object-cover shadow-md group-hover:scale-105 transition-transform duration-300"
                    />
                    {job.company?.is_verified && (
                      <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white p-1 rounded-full shadow-md">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </div>

                  {/* Job Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                      {job.title}
                    </h3>
                    <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                      <Building2 className="w-4 h-4" />
                      <span className="font-medium">{job.company?.name}</span>
                      {job.company?.industry && (
                        <>
                          <span className="text-slate-300">|</span>
                          <span className="text-slate-500">{job.company.industry}</span>
                        </>
                      )}
                    </div>

                    {/* Meta Tags */}
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {job.location && (
                        <span className="flex items-center gap-1 text-sm text-slate-600">
                          <MapPin className="w-4 h-4 text-slate-400" />
                          {job.location}
                        </span>
                      )}
                      {job.salary_min && job.salary_max && (
                        <span className="flex items-center gap-1 text-sm font-semibold text-emerald-600">
                          <DollarSign className="w-4 h-4" />
                          ${(job.salary_min / 1000)}k - ${(job.salary_max / 1000)}k
                        </span>
                      )}
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        job.work_type === 'remote' ? 'bg-emerald-100 text-emerald-700' :
                        job.work_type === 'hybrid' ? 'bg-blue-100 text-blue-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {job.work_type.charAt(0).toUpperCase() + job.work_type.slice(1)}
                      </span>
                    </div>

                    {/* Skills */}
                    {job.skills && job.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {job.skills.slice(0, 4).map((skill, i) => (
                          <span key={i} className="px-2.5 py-1 bg-slate-50 text-slate-600 rounded-lg text-xs font-medium">
                            {skill}
                          </span>
                        ))}
                        {job.skills.length > 4 && (
                          <span className="px-2.5 py-1 text-slate-400 text-xs">
                            +{job.skills.length - 4}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })}
                        </span>
                        {job.application_count > 0 && (
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            {job.application_count} applicants
                          </span>
                        )}
                        {job.view_count > 0 && (
                          <span className="flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            {job.view_count}
                          </span>
                        )}
                      </div>

                      {/* Match Score */}
                      {job.match_score && job.match_score > 70 && (
                        <span className="flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-full text-xs font-semibold">
                          <Sparkles className="w-3.5 h-3.5" />
                          {job.match_score}% Match
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-2 shrink-0">
                    <button
                      onClick={(e) => toggleSaveJob(job.id, e)}
                      className={`p-2.5 rounded-xl transition-all ${
                        savedJobs.includes(job.id)
                          ? 'bg-blue-50 text-blue-600 border border-blue-200'
                          : 'text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      {savedJobs.includes(job.id) ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShareJob(job); }}
                      className="p-2.5 rounded-xl text-slate-400 hover:bg-slate-100 transition-all"
                    >
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Urgent Badge */}
                {job.is_urgent && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs font-bold py-2 text-center rounded-b-2xl">
                    URGENT HIRING
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Share Modal */}
      {shareJob && <ShareModal job={shareJob} onClose={() => setShareJob(null)} />}
    </div>
  );
}
