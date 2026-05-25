import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { mapBackendApplication, mapBackendJob } from '../lib/mappers';
import { Job, JobApplication } from '../lib/types';

export default function RecruiterDashboardPage() {
  const { profile } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    location: '',
    description: '',
    status: 'active',
  });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    if (!profile) return;
    const [jobRes, appRes] = await Promise.all([
      apiRequest<any[]>(`/jobs?status=all&recruiterId=${profile.id}`),
      apiRequest<any[]>(`/applications?recruiterId=${profile.id}`),
    ]);
    setJobs(jobRes.map(mapBackendJob));
    setApplications(appRes.map(mapBackendApplication));
  };

  useEffect(() => {
    fetchData();
  }, [profile]);

  const openEdit = (job: Job) => {
    setSelectedJob(job);
    setEditForm({
      title: job.title,
      location: job.location || '',
      description: job.description,
      status: job.status,
    });
  };

  const saveEdit = async () => {
    if (!selectedJob) return;
    setSaving(true);
    await apiRequest(`/jobs/${selectedJob.id}`, {
      method: 'PATCH',
      body: {
        title: editForm.title,
        location: editForm.location,
        description: editForm.description,
        status: editForm.status,
      },
    });
    setSaving(false);
    setSelectedJob(null);
    fetchData();
  };

  const quickStatus = async (jobId: string, status: 'active' | 'closed' | 'draft') => {
    await apiRequest(`/jobs/${jobId}`, { method: 'PATCH', body: { status } });
    fetchData();
  };

  const deleteJob = async (jobId: string) => {
    const shouldDelete = window.confirm('Delete this job permanently?');
    if (!shouldDelete) return;
    await apiRequest(`/jobs/${jobId}`, { method: 'DELETE' });
    fetchData();
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Recruiter Workspace</p>
          <h1 className="text-3xl font-bold text-slate-900">Hiring Dashboard</h1>
        </div>
        <Link to="/post-job" className="px-5 py-2.5 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-800">Post Job</Link>
      </div>
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><p className="text-sm text-slate-500">My Jobs</p><p className="text-3xl font-bold text-slate-900 mt-1">{jobs.length}</p></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><p className="text-sm text-slate-500">Applications</p><p className="text-3xl font-bold text-slate-900 mt-1">{applications.length}</p></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><p className="text-sm text-slate-500">Active Jobs</p><p className="text-3xl font-bold text-slate-900 mt-1">{jobs.filter((j) => j.status === 'active').length}</p></div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border rounded-2xl p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Recently Posted Jobs</h2>
          {jobs.length === 0 ? (
            <p className="text-slate-500">No jobs posted yet.</p>
          ) : (
            <div className="space-y-3">
              {jobs.slice(0, 6).map((job) => (
                <div key={job.id} className="border rounded-lg p-3 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <Link to={`/jobs/${job.id}`} className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{job.title}</p>
                      <p className="text-sm text-slate-500">{job.location || 'Location not specified'}</p>
                    </Link>
                    <span className={`text-xs px-2 py-1 rounded ${job.status === 'active' ? 'bg-emerald-100 text-emerald-700' : job.status === 'closed' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>{job.status}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button onClick={() => openEdit(job)} className="text-xs px-3 py-1.5 rounded border border-slate-200 hover:bg-slate-50">Edit</button>
                    <button onClick={() => quickStatus(job.id, 'active')} className="text-xs px-3 py-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100">Publish</button>
                    <button onClick={() => quickStatus(job.id, 'closed')} className="text-xs px-3 py-1.5 rounded bg-rose-50 text-rose-700 hover:bg-rose-100">Close</button>
                    <button onClick={() => quickStatus(job.id, 'draft')} className="text-xs px-3 py-1.5 rounded bg-slate-100 text-slate-700 hover:bg-slate-200">Draft</button>
                    <button onClick={() => deleteJob(job.id)} className="text-xs px-3 py-1.5 rounded bg-red-50 text-red-700 hover:bg-red-100">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border rounded-2xl p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Recent Applications</h2>
          {applications.length === 0 ? (
            <p className="text-slate-500">No applications yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 6).map((app) => (
                <Link
                  key={app.id}
                  to={`/applicants?applicationId=${app.id}&applicantId=${app.applicant_id}`}
                  className="block border rounded-lg px-3 py-2 transition hover:border-teal-300 hover:bg-teal-50/40"
                >
                  <p className="font-medium text-slate-900">{app.applicant?.full_name || 'Candidate'}</p>
                  <p className="text-sm text-slate-500">{app.job?.title || 'Job'}</p>
                  <p className="text-xs mt-1 text-slate-500">Status: {app.status.replace('_', ' ')}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>

      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl border p-6 shadow-xl">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Update Job</h3>
            <div className="space-y-3">
              <input className="w-full border rounded-lg px-3 py-2" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              <input className="w-full border rounded-lg px-3 py-2" value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} />
              <textarea className="w-full border rounded-lg px-3 py-2" rows={6} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              <select className="w-full border rounded-lg px-3 py-2" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                <option value="active">Active (visible to job seekers)</option>
                <option value="draft">Draft (not public)</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setSelectedJob(null)} className="px-4 py-2 rounded-lg border">Cancel</button>
              <button onClick={saveEdit} disabled={saving} className="px-4 py-2 rounded-lg bg-teal-700 text-white">{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
