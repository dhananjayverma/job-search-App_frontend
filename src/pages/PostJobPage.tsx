import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, Building2, Briefcase, IndianRupee, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, API_BASE_URL } from '../lib/api';

export default function PostJobPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [form, setForm] = useState({
    title: '',
    companyId: '',
    description: '',
    location: '',
    address: '',
    contactEmail: '',
    contactPhone: '',
    immediateJoiner: 'no',
    jobType: 'full_time',
    workType: 'remote',
    salaryMin: '',
    salaryMax: '',
    experienceMin: '',
    experienceMax: '',
    skills: '',
    status: 'active',
  });

  const fetchCompanies = async () => {
    const data = await apiRequest<any[]>('/jobs/companies');
    setCompanies(data || []);
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const uploadLogo = async (file: File) => {
    if (!form.companyId) {
      alert('Please select a company first.');
      return;
    }

    setUploadingLogo(true);
    const body = new FormData();
    body.append('logo', file);

    const response = await fetch(`${API_BASE_URL}/jobs/companies/${form.companyId}/logo`, {
      method: 'POST',
      body,
    });

    if (!response.ok) {
      setUploadingLogo(false);
      alert('Logo upload failed');
      return;
    }

    setUploadingLogo(false);
    await fetchCompanies();
    alert('Logo uploaded');
  };

  const submit = async () => {
    if (!profile) return;
    if (!form.title || !form.companyId || !form.description || !form.contactEmail || !form.contactPhone || !form.address || form.experienceMin === '') {
      alert('Please fill title, company, description, contact email, contact phone, address, and minimum experience (0 for fresher).');
      return;
    }

    setLoading(true);
    await apiRequest('/jobs', {
      method: 'POST',
      body: {
        title: form.title,
        companyId: form.companyId,
        description: form.description,
        location: form.location,
        address: form.address,
        contactEmail: form.contactEmail,
        contactPhone: form.contactPhone,
        immediateJoiner: form.immediateJoiner === 'yes',
        jobType: form.jobType,
        workType: form.workType,
        salaryMin: form.salaryMin ? parseInt(form.salaryMin) : null,
        salaryMax: form.salaryMax ? parseInt(form.salaryMax) : null,
        experienceMin: parseInt(form.experienceMin),
        experienceMax: form.experienceMax ? parseInt(form.experienceMax) : null,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        status: form.status,
        recruiterId: profile.id,
      },
    });
    setLoading(false);
    alert(form.status === 'active' ? 'Job published' : 'Draft saved');
    navigate('/my-jobs');
  };

  const selectedCompany = companies.find((c) => c._id === form.companyId);

  return (
    <div className="min-h-screen bg-[#f3f6fb] p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Recruiter Studio</p>
        <h1 className="text-3xl font-bold text-slate-900 mt-2">Create Job Posting</h1>
        <p className="text-slate-500 mt-1">Modern, clean job publishing flow with branding and role details.</p>

        <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-6 mt-6">
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Briefcase className="w-4 h-4 text-teal-700" /> Job Details</h2>
              <div className="space-y-3">
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Job title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                <textarea className="w-full border border-slate-200 rounded-lg px-3 py-2 min-h-32" placeholder="Job description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  <select className="w-full border border-slate-200 rounded-lg px-3 py-2" value={form.workType} onChange={(e) => setForm({ ...form, workType: e.target.value })}>
                    <option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">Onsite</option>
                  </select>
                </div>
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Full office address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Contact email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Contact phone" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
                </div>
                <select className="w-full border border-slate-200 rounded-lg px-3 py-2" value={form.immediateJoiner} onChange={(e) => setForm({ ...form, immediateJoiner: e.target.value })}>
                  <option value="no">Immediate joiner: No</option>
                  <option value="yes">Immediate joiner: Yes</option>
                </select>
                <select className="w-full border border-slate-200 rounded-lg px-3 py-2" value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
                  <option value="full_time">Full Time</option><option value="part_time">Part Time</option><option value="internship">Internship</option><option value="contract">Contract</option><option value="freelance">Freelance</option>
                </select>
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Skills (React, Node, MongoDB)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><IndianRupee className="w-4 h-4 text-teal-700" /> Compensation</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Min salary" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })} />
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Max salary" value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value })} />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><GraduationCap className="w-4 h-4 text-teal-700" /> Experience Required</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Min experience (years, 0 for fresher)" value={form.experienceMin} onChange={(e) => setForm({ ...form, experienceMin: e.target.value })} />
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Max experience (optional)" value={form.experienceMax} onChange={(e) => setForm({ ...form, experienceMax: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Building2 className="w-4 h-4 text-teal-700" /> Company & Branding</h2>
              <select className="w-full border border-slate-200 rounded-lg px-3 py-2 mb-3" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                <option value="">Select company</option>
                {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>

              <label className="flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-xl px-3 py-4 cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
                <UploadCloud className="w-4 h-4" /> {uploadingLogo ? 'Uploading...' : 'Upload company logo'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])} />
              </label>

              {selectedCompany?.logoUrl && (
                <img src={selectedCompany.logoUrl} alt={selectedCompany.name} className="mt-3 w-14 h-14 rounded-lg border object-cover" />
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-3">Publish Options</h2>
              <select className="w-full border border-slate-200 rounded-lg px-3 py-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Publish now</option>
                <option value="draft">Save as draft</option>
              </select>
              <button onClick={submit} disabled={loading} className="mt-4 w-full bg-teal-700 hover:bg-teal-800 text-white py-2.5 rounded-lg font-medium">
                {loading ? 'Saving...' : 'Save Job'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
