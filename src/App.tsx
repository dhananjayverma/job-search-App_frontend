import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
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
import { supabase } from './lib/supabase';
import { Users } from 'lucide-react';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AuthRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function RoleRoute({ role, children }: { role: string; children: React.ReactNode }) {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!profile || profile.role !== role) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function DashboardWrapper() {
  const { profile } = useAuth();

  if (profile?.role === 'recruiter') {
    return <RecruiterDashboardPage />;
  }
  if (profile?.role === 'admin') {
    return <AdminDashboardPage />;
  }
  return <DashboardPage />;
}

function SettingsPage() {
  const { profile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    marketing: false,
  });

  const handleSave = async () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 1000);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-8">Settings</h1>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Account</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                <input
                  type="email"
                  value={profile?.email || ''}
                  disabled
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Notifications</h2>
            <div className="space-y-4">
              <label className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">Email notifications</p>
                  <p className="text-sm text-slate-500">Receive updates via email</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.email}
                  onChange={(e) => setNotifications({ ...notifications, email: e.target.checked })}
                  className="w-5 h-5 rounded text-blue-600"
                />
              </label>
              <label className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">Push notifications</p>
                  <p className="text-sm text-slate-500">Get notified in real-time</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.push}
                  onChange={(e) => setNotifications({ ...notifications, push: e.target.checked })}
                  className="w-5 h-5 rounded text-blue-600"
                />
              </label>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ApplicantsPage() {
  const { profile } = useAuth();
  const [applicants, setApplicants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (profile) {
      fetchApplicants();
    }
  }, [profile, filter]);

  const fetchApplicants = async () => {
    if (!profile) return;
    setLoading(true);

    let query = supabase
      .from('job_applications')
      .select(`
        *,
        applicant:profiles(full_name, avatar_url, skills, location, email),
        job:jobs(title, company:companies(name))
      `)
      .eq('recruiter_id', profile.id)
      .order('applied_at', { ascending: false });

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data } = await query;
    setApplicants(data || []);
    setLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase
      .from('job_applications')
      .update({ status })
      .eq('id', id);
    fetchApplicants();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-8">Applicants</h1>

        <div className="flex gap-2 mb-6">
          {['all', 'applied', 'under_review', 'shortlisted', 'selected', 'rejected'].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                filter === s ? 'bg-blue-500 text-white' : 'bg-white text-slate-600'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl p-6">
                <div className="flex gap-4">
                  <div className="w-14 h-14 bg-slate-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 rounded w-1/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : applicants.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No applicants found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {applicants.map((app) => (
              <div key={app.id} className="bg-white rounded-2xl border border-slate-100 p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <img
                      src={app.applicant?.avatar_url || `https://ui-avatars.com/api/?name=${app.applicant?.full_name}`}
                      alt={app.applicant?.full_name}
                      className="w-14 h-14 rounded-full"
                    />
                    <div>
                      <h3 className="font-semibold text-slate-900">{app.applicant?.full_name}</h3>
                      <p className="text-sm text-slate-500">Applied for {app.job?.title}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {(app.applicant?.skills || []).slice(0, 5).map((skill: string, i: number) => (
                          <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <select
                    value={app.status}
                    onChange={(e) => updateStatus(app.id, e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="applied">Applied</option>
                    <option value="under_review">Under Review</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview_scheduled">Interview</option>
                    <option value="selected">Selected</option>
                    <option value="rejected">Rejected</option>
                  </select>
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
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);

    try {
      const { data: existing } = await supabase
        .from('companies')
        .select('id')
        .eq('owner_id', profile.id)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('companies')
          .update(company)
          .eq('id', existing.id);
      } else {
        await supabase
          .from('companies')
          .insert({ ...company, owner_id: profile.id });
      }
    } catch (error) {
      console.error('Error saving company:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-8">Company Profile</h1>

        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Company Name</label>
              <input
                type="text"
                value={company.name || ''}
                onChange={(e) => setCompany({ ...company, name: e.target.value })}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
              <textarea
                value={company.description || ''}
                onChange={(e) => setCompany({ ...company, description: e.target.value })}
                rows={4}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Industry</label>
                <input
                  type="text"
                  value={company.industry || ''}
                  onChange={(e) => setCompany({ ...company, industry: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Company Size</label>
                <select
                  value={company.company_size || ''}
                  onChange={(e) => setCompany({ ...company, company_size: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select</option>
                  <option value="1-10">1-10</option>
                  <option value="11-50">11-50</option>
                  <option value="51-200">51-200</option>
                  <option value="201-500">201-500</option>
                  <option value="501-1000">501-1000</option>
                  <option value="1000+">1000+</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Website</label>
                <input
                  type="url"
                  value={company.website || ''}
                  onChange={(e) => setCompany({ ...company, website: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Location</label>
                <input
                  type="text"
                  value={company.location || ''}
                  onChange={(e) => setCompany({ ...company, location: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Company'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnalyticsPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-8">Analytics</h1>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Views', value: '2,453', change: '+12%' },
            { label: 'Applications', value: '156', change: '+8%' },
            { label: 'Conversion Rate', value: '6.4%', change: '+2%' },
            { label: 'Avg. Time to Hire', value: '14d', change: '-3d' },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-6">
              <p className="text-sm text-slate-500">{stat.label}</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{stat.value}</p>
              <p className="text-sm text-emerald-600 mt-1">{stat.change}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Job Performance</h2>
          <p className="text-slate-500 text-center py-12">Analytics dashboard coming soon</p>
        </div>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<AuthRoute><LoginPage /></AuthRoute>} />
      <Route path="/signup" element={<AuthRoute><SignupPage /></AuthRoute>} />

      {/* Protected Routes - with Layout */}
      <Route element={
        <ProtectedRoute>
          <Layout>
            <Outlet />
          </Layout>
        </ProtectedRoute>
      }>
        {/* Dashboard - Role based */}
        <Route path="dashboard" element={<DashboardWrapper />} />

        {/* Jobs */}
        <Route path="jobs" element={<JobsPage />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />

        {/* Profile */}
        <Route path="profile" element={<ProfilePage />} />

        {/* Messages */}
        <Route path="messages" element={<MessagesPage />} />

        {/* Applications */}
        <Route path="applications" element={<ApplicationsPage />} />

        {/* Notifications */}
        <Route path="notifications" element={<NotificationsPage />} />

        {/* Settings */}
        <Route path="settings" element={<SettingsPage />} />

        {/* Recruiter Routes */}
        <Route path="my-jobs" element={<RoleRoute role="recruiter"><JobsPage /></RoleRoute>} />
        <Route path="post-job" element={<RoleRoute role="recruiter"><PostJobPage /></RoleRoute>} />
        <Route path="applicants" element={<RoleRoute role="recruiter"><ApplicantsPage /></RoleRoute>} />
        <Route path="company" element={<RoleRoute role="recruiter"><CompanyPage /></RoleRoute>} />
        <Route path="analytics" element={<RoleRoute role="recruiter"><AnalyticsPage /></RoleRoute>} />

        {/* Admin Routes */}
        <Route path="admin/*" element={<RoleRoute role="admin"><AdminDashboardPage /></RoleRoute>} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
