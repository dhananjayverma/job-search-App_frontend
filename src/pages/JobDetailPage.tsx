import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Job, Profile } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { apiRequest, API_BASE_URL } from '../lib/api';
import { mapBackendJob, mapUserToProfile } from '../lib/mappers';
import {
  MapPin,
  DollarSign,
  Briefcase,
  Clock,
  Building2,
  Bookmark,
  BookmarkCheck,
  Share2,
  Users,
  Calendar,
  CheckCircle,
  Globe,
  MessageSquare,
  ExternalLink,
  ChevronLeft,
  Sparkles,
  Send,
  X,
  Loader2,
  Video,
  Upload,
  AlertCircle,
  PartyPopper,
  FileText,
  Clock3,
  TrendingUp,
  Award,
  Target,
  FileCheck,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

const TOKEN_KEY = 'job_portal_token';

const getCompanyImage = (name?: string | null, logoUrl?: string | null, size = 200) => {
  if (logoUrl?.startsWith('http')) return logoUrl;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Company')}&background=0f766e&color=fff&size=${size}`;
};

const handleImageError = (event: React.SyntheticEvent<HTMLImageElement>, name?: string | null, size = 200) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=0f766e&color=fff&size=${size}`;
};

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [recruiter, setRecruiter] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [similarJobs, setSimilarJobs] = useState<Job[]>([]);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [selectedResume, setSelectedResume] = useState<string | null>(null);
  const [matchScore, setMatchScore] = useState(0);
  const [missingSkills, setMissingSkills] = useState<string[]>([]);
  const [matchingSkills, setMatchingSkills] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (id) {
      fetchJob();
      if (profile) {
        checkSavedAndApplied();
        calculateMatch();
      }
    }
  }, [id, profile]);

  const fetchJob = async () => {
    try {
      const data = await apiRequest<any>(`/jobs/${id}`);
      const mappedJob = mapBackendJob(data);
      setJob(mappedJob);
      if (data.recruiterId && typeof data.recruiterId !== 'string') {
        setRecruiter(mapUserToProfile(data.recruiterId));
      }
      const similarData = await apiRequest<any[]>('/jobs?status=active');
      setSimilarJobs(similarData.map(mapBackendJob).filter((j) => j.id !== id).slice(0, 4));
    } catch (error) {
      console.error('Error fetching job:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateMatch = () => {
    if (!profile || !job) return;
    const userSkills = (profile.skills || []).map(s => s.toLowerCase());
    const jobSkills = job.skills || [];
    const matching = jobSkills.filter(skill => userSkills.some(us => us.includes(skill.toLowerCase()) || skill.toLowerCase().includes(us)));
    const missing = jobSkills.filter(skill => !userSkills.some(us => us.includes(skill.toLowerCase()) || skill.toLowerCase().includes(us)));
    const score = jobSkills.length > 0 ? Math.round((matching.length / jobSkills.length) * 100) : 0;
    setMatchScore(score);
    setMatchingSkills(matching);
    setMissingSkills(missing);
  };

  const checkSavedAndApplied = async () => {
    if (!profile || !id) return;
    const appliedRes = await apiRequest<any[]>(`/applications?applicantId=${profile.id}&jobId=${id}`);
    setIsSaved(false);
    setHasApplied(appliedRes.length > 0);
    setSelectedResume(profile.resume_url);
  };

  const toggleSaveJob = async () => {
    if (!profile || !id) return;
    setIsSaved(!isSaved);
  };

  const handleApply = async () => {
    if (!profile || !job || !recruiter) return;
    setApplyLoading(true);
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: {
          jobId: job.id,
          applicantId: profile.id,
          recruiterId: recruiter.id,
          resumeUrl: selectedResume || profile.resume_url,
          coverLetter: coverLetter || null,
        },
      });
      setHasApplied(true);
      setShowApplyModal(false);
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Error applying:', error);
    } finally {
      setApplyLoading(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      alert('Please login again to upload resume.');
      return;
    }

    setApplyLoading(true);
    try {
      const body = new FormData();
      body.append('resume', file);

      const response = await fetch(`${API_BASE_URL}/auth/me/resume`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      if (!response.ok) {
        alert('Resume upload failed. Please try again.');
        return;
      }

      const data = await response.json();
      if (data?.resumeUrl) {
        setSelectedResume(data.resumeUrl);
      } else if (data?.resume_url) {
        setSelectedResume(data.resume_url);
      } else if (data?._id) {
        // Fallback for user payload shape from auth routes
        setSelectedResume(data.resumeUrl || null);
      }
      alert('Resume uploaded and selected successfully.');
    } catch (error) {
      console.error('Resume upload failed:', error);
      alert('Resume upload failed. Please try again.');
    } finally {
      setApplyLoading(false);
    }
  };

  const copyJobLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto" />
          <p className="mt-4 text-slate-600">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Briefcase className="w-20 h-20 text-slate-300 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Job Not Found</h2>
        <p className="text-slate-500 mb-6">This job may have been removed or is no longer available.</p>
        <Link to="/jobs" className="btn-primary">Browse All Jobs</Link>
      </div>
    );
  }

  return (
    <div className="job-detail-page min-h-screen bg-[#f6f7f9]">
      {/* Header Section */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="py-3">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-950">
              <ChevronLeft className="h-4 w-4" />
              <span>Back to jobs</span>
            </button>
          </div>

          {/* Job Header */}
          <div className="pb-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
              {/* Company Logo */}
              <div className="relative shrink-0">
                <img
                  src={getCompanyImage(job.company?.name, job.company?.logo_url, 200)}
                  alt={job.company?.name || 'Company'}
                  onError={(event) => handleImageError(event, job.company?.name, 200)}
                  className="h-16 w-16 rounded-lg object-cover lg:h-20 lg:w-20"
                />
                {(job.is_featured || job.company?.is_verified) && (
                  <div className="absolute -bottom-1 -right-1 rounded-full bg-teal-700 p-1 text-white shadow-sm">
                    <CheckCircle className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>

              {/* Job Info */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold leading-tight text-slate-950 lg:text-[28px]">{job.title}</h1>
                      {job.is_featured && (
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">Featured</span>
                      )}
                      {job.is_urgent && (
                        <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">Urgent</span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      <span className="font-medium">{job.company?.name}</span>
                      {job.company?.is_verified && (
                        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">Verified company</span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    {profile?.role === 'job_seeker' && !hasApplied && (
                      <button
                        onClick={() => setShowApplyModal(true)}
                        className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                      >
                        <Send className="h-4 w-4" />
                        Easy Apply
                      </button>
                    )}
                    {hasApplied && (
                      <span className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                        <CheckCircle className="h-4 w-4" />
                        Application Sent
                      </span>
                    )}
                    <button
                      onClick={toggleSaveJob}
                      className={`rounded-lg border p-2.5 transition-all ${isSaved ? 'border-teal-200 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-400 hover:bg-slate-100'}`}
                      aria-label="Save job"
                    >
                      {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    </button>
                    <button onClick={() => setShowShareModal(true)} className="rounded-lg border border-slate-200 p-2.5 text-slate-400 transition-all hover:bg-slate-100" aria-label="Share job">
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Quick Info */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {job.location && (
                    <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {job.location}
                    </span>
                  )}
                  {job.salary_min && job.salary_max && (
                    <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
                      <DollarSign className="h-4 w-4" />
                      ${(job.salary_min / 1000)}k - ${(job.salary_max / 1000)}k / year
                    </span>
                  )}
                  <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${
                    job.work_type === 'remote' ? 'bg-emerald-50 text-emerald-700' :
                    job.work_type === 'hybrid' ? 'bg-teal-50 text-teal-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    <Briefcase className="h-4 w-4" />
                    {job.work_type.charAt(0).toUpperCase() + job.work_type.slice(1)}
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-600">
                    <Clock3 className="h-4 w-4" />
                    {job.job_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center">
                <Clock className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Experience</p>
                <p className="font-bold text-slate-900">{job.experience_min}-{job.experience_max || '+'} yrs</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center">
                <Users className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Openings</p>
                <p className="font-bold text-slate-900">{job.num_openings} positions</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center">
                <Calendar className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Posted</p>
                <p className="font-bold text-slate-900">{formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center">
                <Target className="w-6 h-6 text-red-500 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Deadline</p>
                <p className="font-bold text-slate-900">{job.deadline ? format(new Date(job.deadline), 'MMM d') : 'Open'}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-3">Recruiter Contact</h2>
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <p className="text-slate-700"><span className="font-semibold">Email:</span> {job.contact_email || 'Not provided'}</p>
                <p className="text-slate-700"><span className="font-semibold">Phone:</span> {job.contact_phone || 'Not provided'}</p>
                <p className="text-slate-700 md:col-span-2"><span className="font-semibold">Address:</span> {job.address || job.location || 'Not provided'}</p>
                <p className="text-slate-700 md:col-span-2"><span className="font-semibold">Immediate Joiner:</span> {job.immediate_joiner ? 'Preferred' : 'Not required'}</p>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl border border-slate-100 p-8">
              <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-500" />
                Job Description
              </h2>
              <div className="prose max-w-none">
                <p className="whitespace-pre-line text-slate-700 leading-relaxed">{job.description}</p>
              </div>
            </div>

            {/* Responsibilities */}
            {job.responsibilities && Array.isArray(job.responsibilities) && job.responsibilities.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 p-8">
                <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-500" />
                  What You'll Do
                </h2>
                <ul className="space-y-4">
                  {(job.responsibilities as string[]).map((item, i) => (
                    <li key={i} className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                      </div>
                      <span className="text-slate-700 leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Requirements */}
            {job.requirements && Array.isArray(job.requirements) && job.requirements.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 p-8">
                <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <Award className="w-5 h-5 text-blue-500" />
                  Requirements
                </h2>
                <ul className="space-y-4">
                  {(job.requirements as string[]).map((item, i) => (
                    <li key={i} className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                        <span className="text-blue-600 font-bold text-sm">{i + 1}</span>
                      </div>
                      <span className="text-slate-700 leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Skills */}
            {job.skills && job.skills.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 p-8">
                <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-amber-500" />
                  Required Skills
                </h2>
                <div className="flex flex-wrap gap-3">
                  {job.skills.map((skill, i) => {
                    const hasSkill = matchingSkills.includes(skill);
                    return (
                      <span key={i} className={`px-5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
                        hasSkill
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {hasSkill && <CheckCircle className="w-4 h-4" />}
                        {skill}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Benefits */}
            {job.benefits && Array.isArray(job.benefits) && job.benefits.length > 0 && (
              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-8 text-white">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  Benefits & Perks
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {(job.benefits as string[]).map((benefit, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3">
                      <CheckCircle className="w-5 h-5 text-emerald-300 shrink-0" />
                      <span className="font-medium">{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* AI Match Score */}
            {profile?.role === 'job_seeker' && (
              <div className={`rounded-2xl p-6 text-white relative overflow-hidden ${
                matchScore >= 80 ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                matchScore >= 60 ? 'bg-gradient-to-br from-blue-500 to-indigo-600' :
                'bg-gradient-to-br from-amber-500 to-orange-600'
              }`}>
                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="relative">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-5 h-5" />
                    <span className="font-semibold">AI Match Score</span>
                  </div>
                  <div className="text-6xl font-bold">{matchScore}%</div>
                  <p className="text-sm opacity-90 mt-3">
                    {matchScore >= 80 ? 'Excellent match! Your profile aligns perfectly.' :
                     matchScore >= 60 ? 'Good match. Consider adding missing skills.' :
                     'Moderate match. Highlight transferable skills.'}
                  </p>
                  {missingSkills.length > 0 && (
                    <p className="text-xs mt-3 opacity-75">
                      Missing: {missingSkills.slice(0, 3).join(', ')}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Apply CTA */}
            {profile?.role === 'job_seeker' && !hasApplied && (
              <div className="bg-white rounded-2xl border border-slate-100 p-6">
                <button
                  onClick={() => setShowApplyModal(true)}
                  className="w-full btn-primary text-lg py-4"
                >
                  Apply Now
                </button>
                <p className="text-center text-sm text-slate-500 mt-3">
                  {job.application_count || 0} people have applied
                </p>
              </div>
            )}

            {/* Recruiter Card */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-4">Posted by</h3>
              {recruiter ? (
                <>
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <img
                        src={recruiter.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(recruiter.full_name || 'Recruiter')}&background=0f766e&color=fff&size=200`}
                        alt={recruiter.full_name || 'Recruiter'}
                        onError={(event) => handleImageError(event, recruiter.full_name || 'Recruiter', 200)}
                        className="w-16 h-16 rounded-xl object-cover"
                      />
                      {recruiter.is_online && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{recruiter.full_name || 'Recruiter'}</p>
                      <p className="text-sm text-slate-500">Recruiter at {job.company?.name}</p>
                      <p className="text-xs mt-1">
                        {recruiter.is_online ? (
                          <span className="text-emerald-600 font-medium flex items-center gap-1">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                            Online
                          </span>
                        ) : (
                          <span className="text-slate-400">Offline</span>
                        )}
                      </p>
                    </div>
                  </div>
                  {profile?.role === 'job_seeker' && (
                    <div className="mt-4 space-y-2">
                      <Link
                        to={`/messages?userId=${recruiter.id}`}
                        className="w-full flex items-center justify-center gap-2 py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Chat with Recruiter
                      </Link>
                      <div className="grid grid-cols-2 gap-2">
                        <button className="flex items-center justify-center gap-1 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors">
                          <Video className="w-4 h-4" />
                          Video Call
                        </button>
                        <button className="flex items-center justify-center gap-1 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors">
                          <Calendar className="w-4 h-4" />
                          Schedule
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-6">
                  <p className="text-slate-500">No recruiter info available</p>
                  {profile?.role === 'job_seeker' && (
                    <Link to="/messages" className="inline-flex items-center justify-center gap-2 px-4 py-2 mt-4 bg-blue-500 text-white rounded-xl font-medium">
                      <MessageSquare className="w-4 h-4" />
                      Contact Support
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Company Info */}
            {job.company && (
              <div className="bg-white rounded-2xl border border-slate-100 p-6">
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-4">About Company</h3>
                <div className="flex items-center gap-4 mb-4">
                  <img
                    src={getCompanyImage(job.company.name, job.company.logo_url, 120)}
                    alt={job.company.name}
                    onError={(event) => handleImageError(event, job.company?.name, 120)}
                    className="w-14 h-14 rounded-xl object-cover"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{job.company.name}</p>
                    <p className="text-sm text-slate-500">{job.company.industry}</p>
                  </div>
                </div>
                {job.company.description && (
                  <p className="text-sm text-slate-600 mb-4 line-clamp-3">{job.company.description}</p>
                )}
                <div className="space-y-2 text-sm">
                  {job.company.company_size && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Users className="w-4 h-4" />
                      {job.company.company_size} employees
                    </div>
                  )}
                  {job.company.website && (
                    <a href={job.company.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-600 hover:text-blue-700">
                      <Globe className="w-4 h-4" />
                      Visit website
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Similar Jobs */}
            {similarJobs.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                  <h3 className="font-bold text-slate-900">Similar Jobs</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {similarJobs.map((sj) => (
                    <Link key={sj.id} to={`/jobs/${sj.id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors">
                      <img
                        src={getCompanyImage(sj.company?.name, sj.company?.logo_url, 80)}
                        alt={sj.company?.name || 'Company'}
                        onError={(event) => handleImageError(event, sj.company?.name, 80)}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 truncate text-sm">{sj.title}</p>
                        <p className="text-xs text-slate-500 truncate">{sj.company?.name}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in">
            <div className="sticky top-0 bg-white p-6 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Apply for {job.title}</h2>
                  <p className="text-sm text-slate-500 mt-1">{job.company?.name}</p>
                </div>
                <button onClick={() => setShowApplyModal(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {matchScore < 60 && (
                <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                  <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-amber-800">Low Match Score</p>
                    <p className="text-sm text-amber-700 mt-1">Consider improving your profile or highlighting transferable skills.</p>
                  </div>
                </div>
              )}

              {/* Resume */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">Your Resume</label>
                {selectedResume || profile?.resume_url ? (
                  <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                        <FileCheck className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-medium text-emerald-800">Resume Ready</p>
                        <p className="text-xs text-emerald-600">Your resume is uploaded</p>
                      </div>
                    </div>
                    <label className="text-sm text-blue-600 hover:text-blue-700 font-medium cursor-pointer">
                      Change
                      <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden" />
                    </label>
                  </div>
                ) : (
                  <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/50 transition-all">
                    <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <p className="font-medium text-slate-700">Upload your resume</p>
                    <p className="text-sm text-slate-400 mt-1">PDF, DOC, or DOCX</p>
                    <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden" />
                  </label>
                )}
              </div>

              {/* Cover Letter */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">Cover Letter (Optional)</label>
                <textarea
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  rows={4}
                  placeholder="Tell the recruiter why you're the perfect fit..."
                  className="w-full px-4 py-3 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-all"
                />
              </div>
            </div>

            <div className="sticky bottom-0 bg-white p-6 border-t border-slate-100 flex gap-3">
              <button onClick={() => setShowApplyModal(false)} className="flex-1 py-3 border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 transition-colors">
                Cancel
              </button>
              <button onClick={handleApply} disabled={applyLoading || (!selectedResume && !profile?.resume_url)} className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors">
                {applyLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-10 text-center shadow-2xl animate-scale-in">
            <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/25">
              <PartyPopper className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Application Submitted!</h2>
            <p className="text-slate-600 mb-8">
              Your application for <span className="font-semibold">{job.title}</span> at <span className="font-semibold">{job.company?.name}</span> has been submitted successfully.
            </p>
            <div className="space-y-3">
              <Link to="/applications" className="block w-full py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors">
                Track Application
              </Link>
              <button onClick={() => setShowSuccessModal(false)} className="w-full py-3 border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 transition-colors">
                Continue Browsing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowShareModal(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900">Share Job</h3>
              <button onClick={() => setShowShareModal(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-4 mb-6">
              <button className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#0077B5]/10 hover:bg-[#0077B5]/20 text-[#0077B5] rounded-2xl font-medium transition-colors">
                <ExternalLink className="w-5 h-5" />
                LinkedIn
              </button>
              <button className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#1DA1F2]/10 hover:bg-[#1DA1F2]/20 text-[#1DA1F2] rounded-2xl font-medium transition-colors">
                <ExternalLink className="w-5 h-5" />
                Twitter
              </button>
            </div>
            <div className="relative">
              <input type="text" value={window.location.href} readOnly className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl pr-24" />
              <button onClick={copyJobLink} className={`absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white hover:bg-blue-600'}`}>
                {copied ? <CheckCircle className="w-4 h-4" /> : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
