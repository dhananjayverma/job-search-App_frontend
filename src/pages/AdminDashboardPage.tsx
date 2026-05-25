import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, Profile, Job, Company } from '../lib/supabase';
import {
  Users,
  Briefcase,
  Building2,
  AlertTriangle,
  TrendingUp,
  Ban,
  CheckCircle,
  Search,
  MoreVertical,
  Trash2,
  Eye,
  Shield,
  BarChart3,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function AdminDashboardPage() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState<Profile[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalJobs: 0,
    totalCompanies: 0,
    reportedUsers: 0,
    blockedUsers: 0,
  });

  useEffect(() => {
    if (profile?.role === 'admin') {
      fetchAdminData();
    }
  }, [profile, activeTab, searchQuery]);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const [usersCount, jobsCount, companiesCount] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact' }),
          supabase.from('jobs').select('id', { count: 'exact' }),
          supabase.from('companies').select('id', { count: 'exact' }),
        ]);

        setStats({
          totalUsers: usersCount.count || 0,
          totalJobs: jobsCount.count || 0,
          totalCompanies: companiesCount.count || 0,
          reportedUsers: 0,
          blockedUsers: 0,
        });
      } else if (activeTab === 'users') {
        let query = supabase.from('profiles').select('*').order('created_at', { ascending: false });
        if (searchQuery) {
          query = query.or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`);
        }
        const { data } = await query.limit(50);
        setUsers((data as Profile[]) || []);
      } else if (activeTab === 'jobs') {
        let query = supabase
          .from('jobs')
          .select(`*, company:companies(name)`)
          .order('created_at', { ascending: false });
        if (searchQuery) {
          query = query.ilike('title', `%${searchQuery}%`);
        }
        const { data } = await query.limit(50);
        setJobs((data as Job[]) || []);
      } else if (activeTab === 'companies') {
        let query = supabase.from('companies').select('*').order('created_at', { ascending: false });
        if (searchQuery) {
          query = query.ilike('name', `%${searchQuery}%`);
        }
        const { data } = await query.limit(50);
        setCompanies((data as Company[]) || []);
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleUserBlock = async (userId: string, isBlocked: boolean) => {
    await supabase
      .from('profiles')
      .update({ is_blocked: !isBlocked })
      .eq('id', userId);
    fetchAdminData();
  };

  const deleteUser = async (userId: string) => {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      await supabase.from('profiles').delete().eq('id', userId);
      fetchAdminData();
    }
  };

  const verifyCompany = async (companyId: string) => {
    await supabase
      .from('companies')
      .update({ is_verified: true })
      .eq('id', companyId);
    fetchAdminData();
  };

  const deleteJob = async (jobId: string) => {
    if (confirm('Are you sure you want to delete this job?')) {
      await supabase.from('jobs').delete().eq('id', jobId);
      fetchAdminData();
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-900">Access Denied</h2>
          <p className="text-slate-500 mt-2">You don't have permission to view this page</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-600 mt-1">Manage users, jobs, and platform settings</p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-slate-100 mb-8">
          <div className="flex overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'users', label: 'Users', icon: Users },
              { id: 'jobs', label: 'Jobs', icon: Briefcase },
              { id: 'companies', label: 'Companies', icon: Building2 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 font-medium text-sm border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        {activeTab !== 'overview' && (
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab}...`}
                className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'bg-blue-500' },
                  { label: 'Total Jobs', value: stats.totalJobs, icon: Briefcase, color: 'bg-emerald-500' },
                  { label: 'Companies', value: stats.totalCompanies, icon: Building2, color: 'bg-purple-500' },
                  { label: 'Reported', value: stats.reportedUsers, icon: AlertTriangle, color: 'bg-amber-500' },
                  { label: 'Blocked', value: stats.blockedUsers, icon: Ban, color: 'bg-red-500' },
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
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">User</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Role</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Email</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Status</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Joined</th>
                        <th className="text-right px-6 py-4 text-sm font-medium text-slate-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((user) => (
                        <tr key={user.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.full_name}&background=e2e8f0&color=64748b`}
                                alt={user.full_name || 'User'}
                                className="w-10 h-10 rounded-full"
                              />
                              <span className="font-medium text-slate-900">{user.full_name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                              user.role === 'recruiter' ? 'bg-blue-100 text-blue-700' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              {user.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-600 text-sm">{user.email}</td>
                          <td className="px-6 py-4">
                            {user.is_blocked ? (
                              <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded">Blocked</span>
                            ) : user.is_online ? (
                              <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded">Online</span>
                            ) : (
                              <span className="text-xs text-slate-500 bg-slate-50 px-2 py-1 rounded">Offline</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-500">
                            {user.created_at ? formatDistanceToNow(new Date(user.created_at), { addSuffix: true }) : '-'}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => toggleUserBlock(user.id, user.is_blocked || false)}
                                className={`p-2 rounded-lg ${user.is_blocked ? 'text-emerald-600 hover:bg-emerald-50' : 'text-red-600 hover:bg-red-50'}`}
                              >
                                {user.is_blocked ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                              </button>
                              <button
                                onClick={() => deleteUser(user.id)}
                                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Jobs Tab */}
            {activeTab === 'jobs' && (
              <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Job</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Company</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Status</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Views</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Applications</th>
                        <th className="text-right px-6 py-4 text-sm font-medium text-slate-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.map((job) => (
                        <tr key={job.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <p className="font-medium text-slate-900">{job.title}</p>
                            <p className="text-sm text-slate-500">{job.location}</p>
                          </td>
                          <td className="px-6 py-4 text-slate-600">{(job.company as any)?.name || '-'}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              job.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                              job.status === 'draft' ? 'bg-slate-100 text-slate-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {job.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-600">{job.view_count || 0}</td>
                          <td className="px-6 py-4 text-slate-600">{job.application_count || 0}</td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => deleteJob(job.id)}
                              className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Companies Tab */}
            {activeTab === 'companies' && (
              <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Company</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Industry</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Size</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Verified</th>
                        <th className="text-right px-6 py-4 text-sm font-medium text-slate-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {companies.map((company) => (
                        <tr key={company.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={company.logo_url || `https://ui-avatars.com/api/?name=${company.name}&background=e2e8f0&color=64748b`}
                                alt={company.name}
                                className="w-10 h-10 rounded-lg"
                              />
                              <div>
                                <p className="font-medium text-slate-900">{company.name}</p>
                                <p className="text-sm text-slate-500">{company.location}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-600">{company.industry || '-'}</td>
                          <td className="px-6 py-4 text-slate-600">{company.company_size || '-'}</td>
                          <td className="px-6 py-4">
                            {company.is_verified ? (
                              <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded">Verified</span>
                            ) : (
                              <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">Pending</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {!company.is_verified && (
                              <button
                                onClick={() => verifyCompany(company.id)}
                                className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
