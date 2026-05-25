import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  Briefcase,
  Building2,
  MapPin,
  DollarSign,
  Clock,
  Users,
  Plus,
  X,
  CheckCircle,
  Loader2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

interface JobFormData {
  title: string;
  company_id: string;
  description: string;
  location: string;
  salary_min: string;
  salary_max: string;
  experience_min: string;
  experience_max: string;
  job_type: string;
  work_type: string;
  num_openings: string;
  deadline: string;
  skills: string[];
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
}

export default function PostJobPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [formData, setFormData] = useState<JobFormData>({
    title: '',
    company_id: '',
    description: '',
    location: '',
    salary_min: '',
    salary_max: '',
    experience_min: '',
    experience_max: '',
    job_type: 'full_time',
    work_type: 'remote',
    num_openings: '1',
    deadline: '',
    skills: [],
    responsibilities: [],
    requirements: [],
    benefits: [],
  });
  const [newSkill, setNewSkill] = useState('');
  const [newResponsibility, setNewResponsibility] = useState('');
  const [newRequirement, setNewRequirement] = useState('');
  const [newBenefit, setNewBenefit] = useState('');

  useState(() => {
    const fetchCompanies = async () => {
      if (profile) {
        const { data } = await supabase
          .from('companies')
          .select('*')
          .eq('owner_id', profile.id);
        setCompanies(data || []);
      }
    };
    fetchCompanies();
  });

  const addSkill = () => {
    if (newSkill && !formData.skills.includes(newSkill)) {
      setFormData({ ...formData, skills: [...formData.skills, newSkill] });
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({ ...formData, skills: formData.skills.filter(s => s !== skill) });
  };

  const addItem = (field: keyof JobFormData, value: string, setter: (v: string) => void) => {
    if (value) {
      setFormData({ ...formData, [field]: [...(formData[field] as string[]), value] });
      setter('');
    }
  };

  const removeItem = (field: keyof JobFormData, index: number) => {
    setFormData({
      ...formData,
      [field]: (formData[field] as string[]).filter((_, i) => i !== index),
    });
  };

  const handleSubmit = async (status: 'active' | 'draft') => {
    if (!profile || !formData.company_id) {
      alert('Please select a company');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.from('jobs').insert({
        title: formData.title,
        company_id: formData.company_id,
        recruiter_id: profile.id,
        description: formData.description,
        location: formData.location,
        salary_min: formData.salary_min ? parseInt(formData.salary_min) * 1000 : null,
        salary_max: formData.salary_max ? parseInt(formData.salary_max) * 1000 : null,
        experience_min: formData.experience_min ? parseInt(formData.experience_min) : 0,
        experience_max: formData.experience_max ? parseInt(formData.experience_max) : null,
        job_type: formData.job_type,
        work_type: formData.work_type,
        num_openings: parseInt(formData.num_openings) || 1,
        deadline: formData.deadline || null,
        skills: formData.skills,
        responsibilities: formData.responsibilities,
        requirements: formData.requirements,
        benefits: formData.benefits,
        status,
      }).select().single();

      if (!error && data) {
        navigate('/my-jobs');
      }
    } catch (error) {
      console.error('Error creating job:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalSteps = 4;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-slate-100 rounded-lg"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-semibold text-slate-900">Post a New Job</h1>
                <p className="text-sm text-slate-500">Step {step} of {totalSteps}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleSubmit('draft')}
                disabled={loading}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
              >
                Save Draft
              </button>
              <button
                onClick={() => step < totalSteps ? setStep(step + 1) : handleSubmit('active')}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : step < totalSteps ? (
                  'Continue'
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Publish Job
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 flex items-center gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`flex-1 h-1.5 rounded-full ${
                  s <= step ? 'bg-blue-500' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Form Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Step 1: Basic Info */}
        {step === 1 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-6">Basic Job Information</h2>

            <div className="space-y-6">
              {/* Job Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Job Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Senior Frontend Developer"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Company */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Company *
                </label>
                {companies.length > 0 ? (
                  <select
                    value={formData.company_id}
                    onChange={(e) => setFormData({ ...formData, company_id: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a company</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                ) : (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                    <p className="text-sm text-amber-700">
                      You need to create a company profile first.
                      <button
                        onClick={() => navigate('/company')}
                        className="ml-2 text-amber-800 font-medium underline"
                      >
                        Create Company
                      </button>
                    </p>
                  </div>
                )}
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Location
                </label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., San Francisco, CA (or Remote)"
                    className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Job Type & Work Type */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Job Type
                  </label>
                  <select
                    value={formData.job_type}
                    onChange={(e) => setFormData({ ...formData, job_type: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="full_time">Full Time</option>
                    <option value="part_time">Part Time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                    <option value="freelance">Freelance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Work Type
                  </label>
                  <select
                    value={formData.work_type}
                    onChange={(e) => setFormData({ ...formData, work_type: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                  </select>
                </div>
              </div>

              {/* Number of Openings */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Number of Openings
                </label>
                <div className="relative">
                  <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="number"
                    value={formData.num_openings}
                    onChange={(e) => setFormData({ ...formData, num_openings: e.target.value })}
                    min="1"
                    className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-6">Job Details</h2>

            <div className="space-y-6">
              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Job Description *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={8}
                  placeholder="Describe the role, team, and what makes this opportunity exciting..."
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              {/* Salary Range */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Salary Range (annual, in thousands)
                </label>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="number"
                      value={formData.salary_min}
                      onChange={(e) => setFormData({ ...formData, salary_min: e.target.value })}
                      placeholder="Min (e.g., 80)"
                      className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="number"
                      value={formData.salary_max}
                      onChange={(e) => setFormData({ ...formData, salary_max: e.target.value })}
                      placeholder="Max (e.g., 120)"
                      className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Experience */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Experience Required (years)
                </label>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="number"
                      value={formData.experience_min}
                      onChange={(e) => setFormData({ ...formData, experience_min: e.target.value })}
                      placeholder="Min (e.g., 2)"
                      min="0"
                      className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="number"
                      value={formData.experience_max}
                      onChange={(e) => setFormData({ ...formData, experience_max: e.target.value })}
                      placeholder="Max (e.g., 5)"
                      min="0"
                      className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Required Skills
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {formData.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm flex items-center gap-1"
                    >
                      {skill}
                      <button onClick={() => removeSkill(skill)}>
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                    placeholder="Add a skill"
                    className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={addSkill}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Application Deadline */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Application Deadline
                </label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Requirements */}
        {step === 3 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-6">Requirements & Responsibilities</h2>

            <div className="space-y-8">
              {/* Responsibilities */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Key Responsibilities
                </label>
                <div className="space-y-2 mb-3">
                  {formData.responsibilities.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                    >
                      <span className="text-sm text-slate-700">{item}</span>
                      <button onClick={() => removeItem('responsibilities', i)}>
                        <X className="w-4 h-4 text-slate-400 hover:text-slate-600" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newResponsibility}
                    onChange={(e) => setNewResponsibility(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addItem('responsibilities', newResponsibility, setNewResponsibility)}
                    placeholder="Add a responsibility"
                    className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => addItem('responsibilities', newResponsibility, setNewResponsibility)}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Requirements */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Requirements
                </label>
                <div className="space-y-2 mb-3">
                  {formData.requirements.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                    >
                      <span className="text-sm text-slate-700">{item}</span>
                      <button onClick={() => removeItem('requirements', i)}>
                        <X className="w-4 h-4 text-slate-400 hover:text-slate-600" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRequirement}
                    onChange={(e) => setNewRequirement(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addItem('requirements', newRequirement, setNewRequirement)}
                    placeholder="Add a requirement"
                    className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => addItem('requirements', newRequirement, setNewRequirement)}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* AI Suggestions */}
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-6 border border-emerald-200">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                  <span className="font-medium text-emerald-800">AI Suggestions</span>
                </div>
                <p className="text-sm text-emerald-700 mb-4">
                  Based on similar roles, here are some common requirements:
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Strong communication skills', 'Problem-solving ability', 'Team collaboration', 'Agile methodology', 'Version control (Git)'].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setFormData({
                        ...formData,
                        requirements: [...formData.requirements, suggestion]
                      })}
                      className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-sm hover:bg-emerald-200"
                    >
                      + {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Publish */}
        {step === 4 && (
          <div className="space-y-6">
            {/* Review */}
            <div className="bg-white rounded-2xl border border-slate-100 p-8">
              <h2 className="text-lg font-semibold text-slate-900 mb-6">Review Your Job Post</h2>

              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">Job Title</p>
                    <p className="font-medium text-slate-900">{formData.title || 'Not set'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Location</p>
                    <p className="font-medium text-slate-900">{formData.location || 'Not set'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Job Type</p>
                    <p className="font-medium text-slate-900 capitalize">{formData.job_type.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Work Type</p>
                    <p className="font-medium text-slate-900 capitalize">{formData.work_type}</p>
                  </div>
                  {formData.salary_min && formData.salary_max && (
                    <div>
                      <p className="text-sm text-slate-500">Salary Range</p>
                      <p className="font-medium text-slate-900">
                        ${formData.salary_min}k - ${formData.salary_max}k
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-slate-500">Experience</p>
                    <p className="font-medium text-slate-900">
                      {formData.experience_min || 0}-{formData.experience_max || '∞'} years
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Openings</p>
                    <p className="font-medium text-slate-900">{formData.num_openings}</p>
                  </div>
                  {formData.deadline && (
                    <div>
                      <p className="text-sm text-slate-500">Deadline</p>
                      <p className="font-medium text-slate-900">{formData.deadline}</p>
                    </div>
                  )}
                </div>

                {formData.skills.length > 0 && (
                  <div>
                    <p className="text-sm text-slate-500 mb-2">Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {formData.skills.map((skill, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Benefits */}
            <div className="bg-white rounded-2xl border border-slate-100 p-8">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Benefits & Perks</h2>
              <div className="space-y-2 mb-3">
                {formData.benefits.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <span className="text-sm text-slate-700">{item}</span>
                    <button onClick={() => removeItem('benefits', i)}>
                      <X className="w-4 h-4 text-slate-400 hover:text-slate-600" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBenefit}
                  onChange={(e) => setNewBenefit(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addItem('benefits', newBenefit, setNewBenefit)}
                  placeholder="e.g., Health insurance, Remote work, Stock options"
                  className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => addItem('benefits', newBenefit, setNewBenefit)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Boost Options */}
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border border-amber-200 p-8">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Boost Your Job Post</h2>
              <p className="text-sm text-slate-600 mb-4">
                Get more visibility and attract top talent faster.
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <button className="p-4 bg-white rounded-xl border border-slate-200 hover:border-amber-300 text-left transition-colors">
                  <div className="flex items-center gap-3 mb-2">
                    <Sparkles className="w-5 h-5 text-amber-500" />
                    <span className="font-medium text-slate-900">Featured Job</span>
                  </div>
                  <p className="text-xs text-slate-500">Appear at the top of search results</p>
                </button>
                <button className="p-4 bg-white rounded-xl border border-slate-200 hover:border-amber-300 text-left transition-colors">
                  <div className="flex items-center gap-3 mb-2">
                    <Briefcase className="w-5 h-5 text-amber-500" />
                    <span className="font-medium text-slate-900">Urgent Hiring</span>
                  </div>
                  <p className="text-xs text-slate-500">Highlight urgency to candidates</p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-8">
          <button
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1}
            className="px-6 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
        </div>
      </div>
    </div>
  );
}
