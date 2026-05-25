import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import JobsPage from './pages/JobsPage';
import JobDetailPage from './pages/JobDetailPage';
import ProfilePage from './pages/ProfilePage';
import MessagesPage from './pages/MessagesPage';
import ApplicationsPage from './pages/ApplicationsPage';
import NotificationsPage from './pages/NotificationsPage';
import RecruiterDashboardPage from './pages/RecruiterDashboardPage';
import PostJobPage from './pages/PostJobPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { Users, Building2, MapPin, Mail, Briefcase } from 'lucide-react';
import { apiRequest } from './lib/api';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AuthRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function RoleRoute({ role, children }: { role: string; children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!profile || profile.role !== role) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function DashboardWrapper() {
  const { profile } = useAuth();
  if (profile?.role === 'recruiter') return <RecruiterDashboardPage />;
  if (profile?.role === 'admin') return <AdminDashboardPage />;
  return <DashboardPage />;
}

function SettingsPage() {
  const { profile } = useAuth();
  return <div className="p-6">Settings for {profile?.email}</div>;
}

function ApplicantsPage() {
  const { profile } = useAuth();
  const [applicants, setApplicants] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [searchParams] = useSearchParams();
  const focusApplicationId = searchParams.get('applicationId');
  const focusApplicantId = searchParams.get('applicantId');

  useEffect(() => {
    const run = async () => {
      if (!profile) return;
      const params = new URLSearchParams({ recruiterId: profile.id });
      if (filter !== 'all') params.set('status', filter);
      const all = await apiRequest<any[]>(`/applications?${params.toString()}`);
      if (focusApplicantId) {
        setApplicants([
          ...all.filter((a) => a.applicantId?._id === focusApplicantId),
          ...all.filter((a) => a.applicantId?._id !== focusApplicantId),
        ]);
      } else {
        setApplicants(all);
      }
    };
    run();
  }, [profile, filter, focusApplicantId]);

  useEffect(() => {
    if (!focusApplicationId) return;
    const el = document.getElementById(`application-${focusApplicationId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [applicants, focusApplicationId]);

  const updateStatus = async (id: string, status: string) => {
    await apiRequest(`/applications/${id}`, { method: 'PATCH', body: { status } });
    setApplicants((prev) => prev.map((a) => (a._id === id ? { ...a, status } : a)));
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Recruiter Workspace</p>
        <h1 className="text-3xl font-bold text-slate-900">Applicants Pipeline</h1>
        <p className="text-slate-500 mt-1 mb-6">Review candidates and move them through hiring stages.</p>

        <div className="flex flex-wrap gap-2 mb-6">
          {['all', 'applied', 'under_review', 'shortlisted', 'selected', 'rejected'].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                filter === s ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {applicants.length === 0 ? (
          <div className="bg-white border rounded-2xl p-10 text-center text-slate-500">
            <Users className="w-8 h-8 mx-auto mb-3 text-slate-300" />
            No applicants found
          </div>
        ) : (
          <div className="space-y-3">
            {applicants.map((a) => (
              <div
                id={`application-${a._id}`}
                key={a._id}
                className={`bg-white border rounded-2xl p-4 shadow-sm ${focusApplicationId === a._id ? 'border-teal-300 ring-2 ring-teal-100' : 'border-slate-200'}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{a.applicantId?.fullName || 'Candidate'}</p>
                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                      <Briefcase className="w-3.5 h-3.5" />
                      {a.jobId?.title || 'Job'}
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-500 mt-2">
                      {a.applicantId?.email && <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{a.applicantId.email}</span>}
                      {a.applicantId?.location && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{a.applicantId.location}</span>}
                    </div>

                    {a.applicantId?.bio && (
                      <p className="mt-3 text-sm text-slate-700 leading-6">{a.applicantId.bio}</p>
                    )}

                    {!!a.applicantId?.skills?.length && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {a.applicantId.skills.slice(0, 8).map((skill: string) => (
                          <span key={skill} className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700">{skill}</span>
                        ))}
                      </div>
                    )}

                    {a.coverLetter && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                        <p className="font-medium text-slate-800 mb-1">Cover Letter</p>
                        <p className="line-clamp-4 whitespace-pre-line">{a.coverLetter}</p>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {a.resumeUrl ? (
                        <a
                          href={a.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-100"
                        >
                          View Resume
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Resume not provided</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-1 rounded bg-slate-100 text-slate-600">Current: {a.status.replace('_', ' ')}</span>
                    <select value={a.status} onChange={(e) => updateStatus(a._id, e.target.value)} className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm">
                      <option value="applied">Applied</option><option value="under_review">Under Review</option><option value="shortlisted">Shortlisted</option><option value="interview_scheduled">Interview</option><option value="selected">Selected</option><option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CompanyPage() {
  const { profile } = useAuth();
  const [company, setCompany] = useState<any>({});
  const [companies, setCompanies] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const loadCompanies = async () => {
    if (!profile) return;
    const data = await apiRequest<any[]>(`/jobs/companies?ownerId=${profile.id}`);
    setCompanies(data || []);
  };

  useEffect(() => {
    loadCompanies();
  }, [profile?.id]);

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    await apiRequest('/jobs/companies', { method: 'POST', body: { ...company, ownerId: profile.id } });
    setToast('Company added successfully');
    setCompany({});
    await loadCompanies();
    setSaving(false);
    setTimeout(() => setToast(''), 2200);
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Recruiter Workspace</p>
        <h1 className="text-3xl font-bold mb-1 text-slate-900">Company Profile</h1>
        <p className="text-slate-500 mb-6">This information appears on your job listings for candidates.</p>

      {toast && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {toast}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">Company Name</label>
          <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="e.g. TalentDesk Pvt Ltd" value={company.name || ''} onChange={(e) => setCompany({ ...company, name: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">Industry</label>
          <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="e.g. Software, Fintech" value={company.industry || ''} onChange={(e) => setCompany({ ...company, industry: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">Location</label>
          <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="e.g. Bengaluru, India" value={company.location || ''} onChange={(e) => setCompany({ ...company, location: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">Description</label>
          <textarea className="w-full border border-slate-200 rounded-lg px-3 py-2 min-h-28" placeholder="Write a short company description" value={company.description || ''} onChange={(e) => setCompany({ ...company, description: e.target.value })} />
        </div>
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-700 text-white rounded-lg font-medium hover:bg-teal-800 disabled:opacity-60">
          <Building2 className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Company'}
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Your Companies</h2>
        {companies.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No companies added yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {companies.map((c) => (
              <div key={c._id} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="font-medium text-slate-900">{c.name}</p>
                <p className="text-sm text-slate-600">{c.industry || 'Industry not set'} {c.location ? `· ${c.location}` : ''}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

function AnalyticsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    selectedCandidates: 0,
    shortlistedCandidates: 0,
    rejectedCandidates: 0,
    totalViews: 0,
    avgApplicationsPerJob: 0,
  });
  const [topJobs, setTopJobs] = useState<Array<{ id: string; title: string; applications: number; views: number }>>([]);

  useEffect(() => {
    const run = async () => {
      if (!profile) return;
      setLoading(true);
      const [jobs, applications] = await Promise.all([
        apiRequest<any[]>(`/jobs?status=all&recruiterId=${profile.id}`),
        apiRequest<any[]>(`/applications?recruiterId=${profile.id}`),
      ]);

      const totalJobs = jobs.length;
      const activeJobs = jobs.filter((j) => j.status === 'active').length;
      const totalApplications = applications.length;
      const selectedCandidates = applications.filter((a) => a.status === 'selected').length;
      const shortlistedCandidates = applications.filter((a) => a.status === 'shortlisted').length;
      const rejectedCandidates = applications.filter((a) => a.status === 'rejected').length;
      const totalViews = jobs.reduce((sum, job) => sum + (job.viewCount || 0), 0);
      const avgApplicationsPerJob = totalJobs ? Math.round((totalApplications / totalJobs) * 10) / 10 : 0;

      setStats({
        totalJobs,
        activeJobs,
        totalApplications,
        selectedCandidates,
        shortlistedCandidates,
        rejectedCandidates,
        totalViews,
        avgApplicationsPerJob,
      });

      const ranked = jobs
        .map((job) => ({
          id: job._id,
          title: job.title,
          applications: job.applicationCount || 0,
          views: job.viewCount || 0,
        }))
        .sort((a, b) => b.applications - a.applications || b.views - a.views)
        .slice(0, 5);
      setTopJobs(ranked);
      setLoading(false);
    };

    run();
  }, [profile?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f7fb] p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="h-10 w-56 bg-slate-200 rounded animate-pulse mb-6" />
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f7fb] p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Recruiter Workspace</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Hiring Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">Track performance of your job posts and candidate funnel.</p>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">
          {[
            { label: 'Total Jobs', value: stats.totalJobs, color: 'from-teal-600 to-cyan-600' },
            { label: 'Active Jobs', value: stats.activeJobs, color: 'from-emerald-600 to-teal-600' },
            { label: 'Applications', value: stats.totalApplications, color: 'from-blue-600 to-indigo-600' },
            { label: 'Total Views', value: stats.totalViews, color: 'from-violet-600 to-purple-600' },
          ].map((item) => (
            <div key={item.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{item.value}</p>
              <div className={`h-1.5 rounded-full bg-gradient-to-r ${item.color} mt-4`} />
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900 mb-4">Top Performing Jobs</h2>
            {topJobs.length === 0 ? (
              <p className="text-slate-500">No jobs posted yet.</p>
            ) : (
              <div className="space-y-3">
                {topJobs.map((job, idx) => (
                  <div key={job.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{idx + 1}. {job.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{job.views} views</p>
                    </div>
                    <span className="text-sm font-semibold text-teal-700">{job.applications} applications</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900 mb-4">Candidate Funnel</h2>
            <div className="space-y-3">
              <div className="rounded-xl bg-amber-50 px-3 py-2">
                <p className="text-xs text-amber-700">Shortlisted</p>
                <p className="text-xl font-bold text-amber-800">{stats.shortlistedCandidates}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 px-3 py-2">
                <p className="text-xs text-emerald-700">Selected</p>
                <p className="text-xl font-bold text-emerald-800">{stats.selectedCandidates}</p>
              </div>
              <div className="rounded-xl bg-rose-50 px-3 py-2">
                <p className="text-xs text-rose-700">Rejected</p>
                <p className="text-xl font-bold text-rose-800">{stats.rejectedCandidates}</p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-700">Avg applications/job</p>
                <p className="text-xl font-bold text-slate-900">{stats.avgApplicationsPerJob}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthRoute><LoginPage /></AuthRoute>} />
      <Route path="/signup" element={<AuthRoute><SignupPage /></AuthRoute>} />
      <Route element={<ProtectedRoute><Layout><Outlet /></Layout></ProtectedRoute>}>
        <Route path="dashboard" element={<DashboardWrapper />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="my-jobs" element={<RoleRoute role="recruiter"><JobsPage /></RoleRoute>} />
        <Route path="post-job" element={<RoleRoute role="recruiter"><PostJobPage /></RoleRoute>} />
        <Route path="applicants" element={<RoleRoute role="recruiter"><ApplicantsPage /></RoleRoute>} />
        <Route path="company" element={<RoleRoute role="recruiter"><CompanyPage /></RoleRoute>} />
        <Route path="analytics" element={<RoleRoute role="recruiter"><AnalyticsPage /></RoleRoute>} />
        <Route path="admin/*" element={<RoleRoute role="admin"><AdminDashboardPage /></RoleRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>;
}
