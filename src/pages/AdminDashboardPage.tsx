import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

export default function AdminDashboardPage() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({ users: 0, jobs: 0, companies: 0 });

  useEffect(() => {
    const run = async () => {
      const [users, jobs, companies] = await Promise.all([
        apiRequest<any[]>('/auth/users'),
        apiRequest<any[]>('/jobs?status=all'),
        apiRequest<any[]>('/jobs/companies'),
      ]);
      setStats({ users: users.length, jobs: jobs.length, companies: companies.length });
    };
    if (profile?.role === 'admin') run();
  }, [profile]);

  if (profile?.role !== 'admin') return <div className="p-8">Access denied.</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border rounded-xl p-4"><p>Users</p><p className="text-3xl font-bold">{stats.users}</p></div>
        <div className="bg-white border rounded-xl p-4"><p>Jobs</p><p className="text-3xl font-bold">{stats.jobs}</p></div>
        <div className="bg-white border rounded-xl p-4"><p>Companies</p><p className="text-3xl font-bold">{stats.companies}</p></div>
      </div>
    </div>
  );
}
