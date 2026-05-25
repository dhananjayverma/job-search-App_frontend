import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, Profile } from '../lib/supabase';
import {
  MapPin,
  Mail,
  Phone,
  Globe,
  Linkedin,
  Github,
  ExternalLink,
  Edit2,
  Briefcase,
  GraduationCap,
  Code,
  Languages,
  Upload,
  FileText,
  CheckCircle,
  X,
  Loader2,
  Share2,
  QrCode,
  Download,
  Sparkles,
  Calendar,
  Building2,
  Award,
} from 'lucide-react';
import { format } from 'date-fns';

export default function ProfilePage() {
  const { profile, updateProfile, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [activeTab, setActiveTab] = useState('about');
  const [formData, setFormData] = useState({
    full_name: '',
    bio: '',
    location: '',
    phone: '',
    website: '',
    linkedin_url: '',
    github_url: '',
    portfolio_url: '',
    preferred_location: '',
    preferred_salary_min: '',
    preferred_salary_max: '',
    work_type: 'any',
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [experience, setExperience] = useState<any[]>([]);
  const [education, setEducation] = useState<any[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [newLanguage, setNewLanguage] = useState('');
  const [certifications, setCertifications] = useState<any[]>([]);
  const [newCertification, setNewCertification] = useState({ name: '', issuer: '', date: '' });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        bio: profile.bio || '',
        location: profile.location || '',
        phone: profile.phone || '',
        website: profile.website || '',
        linkedin_url: profile.linkedin_url || '',
        github_url: profile.github_url || '',
        portfolio_url: profile.portfolio_url || '',
        preferred_location: profile.preferred_location || '',
        preferred_salary_min: profile.preferred_salary_min?.toString() || '',
        preferred_salary_max: profile.preferred_salary_max?.toString() || '',
        work_type: profile.work_type || 'any',
      });
      setSkills(profile.skills || []);
      setExperience((profile.experience as any[]) || []);
      setEducation((profile.education as any[]) || []);
      setLanguages(profile.languages || []);
    }
  }, [profile]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await updateProfile({
        ...formData,
        preferred_salary_min: formData.preferred_salary_min ? parseInt(formData.preferred_salary_min) : null,
        preferred_salary_max: formData.preferred_salary_max ? parseInt(formData.preferred_salary_max) : null,
        skills,
        experience,
        education,
        languages,
      });

      if (!error) {
        setIsEditing(false);
        await refreshProfile();
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.id}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        await updateProfile({ avatar_url: data.publicUrl });
        await refreshProfile();
      }
    } catch (error) {
      console.error('Error uploading avatar:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.id}/resume.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(fileName, file, { upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage.from('resumes').getPublicUrl(fileName);
        await updateProfile({ resume_url: data.publicUrl });
        await refreshProfile();
      }
    } catch (error) {
      console.error('Error uploading resume:', error);
    } finally {
      setUploading(false);
    }
  };

  const addSkill = () => {
    if (newSkill && !skills.includes(newSkill)) {
      setSkills([...skills, newSkill]);
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill));
  };

  const addLanguage = () => {
    if (newLanguage && !languages.includes(newLanguage)) {
      setLanguages([...languages, newLanguage]);
      setNewLanguage('');
    }
  };

  const addExperience = () => {
    setExperience([
      ...experience,
      {
        id: Date.now(),
        title: '',
        company: '',
        location: '',
        start_date: '',
        end_date: '',
        description: '',
        current: false,
      },
    ]);
  };

  const addEducation = () => {
    setEducation([
      ...education,
      {
        id: Date.now(),
        school: '',
        degree: '',
        field: '',
        start_date: '',
        end_date: '',
        current: false,
      },
    ]);
  };

  const addCertification = () => {
    if (newCertification.name) {
      setCertifications([...certifications, { ...newCertification, id: Date.now() }]);
      setNewCertification({ name: '', issuer: '', date: '' });
    }
  };

  const updateExperience = (id: number, updates: any) => {
    setExperience(experience.map(e => e.id === id ? { ...e, ...updates } : e));
  };

  const updateEducation = (id: number, updates: any) => {
    setEducation(education.map(e => e.id === id ? { ...e, ...updates } : e));
  };

  const removeExperience = (id: number) => {
    setExperience(experience.filter(e => e.id !== id));
  };

  const removeEducation = (id: number) => {
    setEducation(education.filter(e => e.id !== id));
  };

  const shareProfile = () => {
    const url = `${window.location.origin}/profile/${profile?.id}`;
    navigator.share?.({ url }) || navigator.clipboard.writeText(url);
  };

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Cover */}
      <div className="h-48 bg-gradient-to-r from-blue-500 via-blue-600 to-blue-700 relative">
        <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px'}} />
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20">
        {/* Profile Header */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            {/* Avatar */}
            <div className="relative">
              <img
                src={profile.avatar_url || `https://ui-avatars.com/api/?name=${profile.full_name || 'User'}&background=3b82f6&color=fff&size=200`}
                alt={profile.full_name || 'User'}
                className="w-32 h-32 rounded-2xl object-cover border-4 border-white shadow-lg"
              />
              {isEditing && (
                <label className="absolute bottom-0 right-0 p-2 bg-blue-500 text-white rounded-lg cursor-pointer hover:bg-blue-600 transition-colors shadow-lg">
                  <Upload className="w-4 h-4" />
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
              )}
              {profile.is_verified && (
                <div className="absolute -top-2 -right-2 bg-blue-500 text-white p-1.5 rounded-full">
                  <CheckCircle className="w-4 h-4" />
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-2xl">
                  <Loader2 className="w-6 h-6 animate-spin text-white" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      className="text-2xl font-bold text-slate-900 border-b-2 border-blue-500 focus:outline-none bg-transparent"
                    />
                  ) : (
                    <h1 className="text-2xl font-bold text-slate-900">{profile.full_name}</h1>
                  )}
                  <p className="text-slate-500 mt-1 capitalize">{profile.role?.replace('_', ' ')}</p>
                  {profile.location && (
                    <p className="text-slate-600 flex items-center gap-1 mt-2">
                      <MapPin className="w-4 h-4" />
                      {profile.location}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={shareProfile}
                    className="p-2 hover:bg-slate-100 rounded-lg"
                    title="Share Profile"
                  >
                    <Share2 className="w-5 h-5 text-slate-600" />
                  </button>
                  <button
                    onClick={() => setShowQR(!showQR)}
                    className="p-2 hover:bg-slate-100 rounded-lg"
                    title="QR Code"
                  >
                    <QrCode className="w-5 h-5 text-slate-600" />
                  </button>
                  <button
                    onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                    disabled={loading}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors ${
                      isEditing
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isEditing ? (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        Save
                      </>
                    ) : (
                      <>
                        <Edit2 className="w-4 h-4" />
                        Edit
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Profile Completion */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-500">Profile Strength</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-blue-600">{profile.profile_completed}%</span>
                    {profile.profile_completed === 100 && (
                      <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Complete!</span>
                    )}
                  </div>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full transition-all ${
                      profile.profile_completed === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-500 to-blue-600'
                    }`}
                    style={{ width: `${profile.profile_completed}%` }}
                  />
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-4 gap-4 mt-6">
                <div className="text-center p-3 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">0</p>
                  <p className="text-xs text-slate-500">Applications</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">0</p>
                  <p className="text-xs text-slate-500">Interviews</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">0</p>
                  <p className="text-xs text-slate-500">Profile Views</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">0</p>
                  <p className="text-xs text-slate-500">Saved Jobs</p>
                </div>
              </div>
            </div>
          </div>

          {/* QR Code Modal */}
          {showQR && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowQR(false)}>
              <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Share Profile</h3>
                  <button onClick={() => setShowQR(false)} className="p-1 hover:bg-slate-100 rounded">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="bg-slate-100 p-8 rounded-xl flex items-center justify-center">
                  <QrCode className="w-32 h-32 text-slate-400" />
                </div>
                <p className="text-center text-sm text-slate-500 mt-4">
                  Scan to view profile
                </p>
                <button className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600">
                  <Download className="w-4 h-4" />
                  Download QR
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-slate-100 mb-6 overflow-x-auto">
          <div className="flex">
            {['about', 'experience', 'skills', 'preferences'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-4 font-medium text-sm capitalize whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 pb-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* About Tab */}
            {activeTab === 'about' && (
              <>
                {/* Bio */}
                <div className="bg-white rounded-2xl border border-slate-100 p-6">
                  <h2 className="text-lg font-semibold text-slate-900 mb-4">About</h2>
                  {isEditing ? (
                    <textarea
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      rows={4}
                      placeholder="Write a compelling bio that highlights your professional journey..."
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  ) : (
                    <p className="text-slate-600 whitespace-pre-line">
                      {profile.bio || 'No bio yet. Click edit to add one.'}
                    </p>
                  )}
                </div>

                {/* Experience */}
                <div className="bg-white rounded-2xl border border-slate-100 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-slate-900">Work Experience</h2>
                    {isEditing && (
                      <button onClick={addExperience} className="text-blue-600 text-sm font-medium flex items-center gap-1">
                        <span>+</span> Add
                      </button>
                    )}
                  </div>
                  <div className="space-y-6">
                    {experience.length === 0 ? (
                      <div className="text-center py-8 text-slate-500">
                        <Briefcase className="w-12 h-12 mx-auto mb-2 opacity-30" />
                        <p>No experience added yet</p>
                        {isEditing && (
                          <button onClick={addExperience} className="text-blue-600 mt-2">
                            Add your first experience
                          </button>
                        )}
                      </div>
                    ) : (
                      experience.map((exp, i) => (
                        <div key={exp.id || i} className="relative">
                          {i !== experience.length - 1 && (
                            <div className="absolute left-5 top-14 bottom-0 w-0.5 bg-slate-200" />
                          )}
                          <div className="flex gap-4">
                            <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                              <Briefcase className="w-5 h-5 text-slate-600" />
                            </div>
                            <div className="flex-1">
                              {isEditing ? (
                                <div className="space-y-3">
                                  <input
                                    type="text"
                                    value={exp.title}
                                    onChange={(e) => updateExperience(exp.id, { title: e.target.value })}
                                    placeholder="Job Title"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={exp.company}
                                    onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                                    placeholder="Company"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      type="text"
                                      value={exp.start_date}
                                      onChange={(e) => updateExperience(exp.id, { start_date: e.target.value })}
                                      placeholder="Start Date"
                                      className="px-3 py-2 border border-slate-200 rounded-lg"
                                    />
                                    <input
                                      type="text"
                                      value={exp.end_date}
                                      onChange={(e) => updateExperience(exp.id, { end_date: e.target.value })}
                                      placeholder="End Date"
                                      className="px-3 py-2 border border-slate-200 rounded-lg"
                                    />
                                  </div>
                                  <textarea
                                    value={exp.description}
                                    onChange={(e) => updateExperience(exp.id, { description: e.target.value })}
                                    placeholder="Description..."
                                    rows={2}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg resize-none"
                                  />
                                  <button
                                    onClick={() => removeExperience(exp.id)}
                                    className="text-red-500 text-sm"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <h3 className="font-semibold text-slate-900">{exp.title}</h3>
                                  <p className="text-slate-600">{exp.company}</p>
                                  <p className="text-sm text-slate-500">
                                    {exp.start_date} - {exp.current ? 'Present' : exp.end_date}
                                  </p>
                                  {exp.description && (
                                    <p className="text-sm text-slate-600 mt-2">{exp.description}</p>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Education */}
                <div className="bg-white rounded-2xl border border-slate-100 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-slate-900">Education</h2>
                    {isEditing && (
                      <button onClick={addEducation} className="text-blue-600 text-sm font-medium flex items-center gap-1">
                        <span>+</span> Add
                      </button>
                    )}
                  </div>
                  <div className="space-y-6">
                    {education.length === 0 ? (
                      <div className="text-center py-8 text-slate-500">
                        <GraduationCap className="w-12 h-12 mx-auto mb-2 opacity-30" />
                        <p>No education added yet</p>
                        {isEditing && (
                          <button onClick={addEducation} className="text-blue-600 mt-2">
                            Add your education
                          </button>
                        )}
                      </div>
                    ) : (
                      education.map((edu, i) => (
                        <div key={edu.id || i} className="relative">
                          {i !== education.length - 1 && (
                            <div className="absolute left-5 top-14 bottom-0 w-0.5 bg-slate-200" />
                          )}
                          <div className="flex gap-4">
                            <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                              <GraduationCap className="w-5 h-5 text-slate-600" />
                            </div>
                            <div className="flex-1">
                              {isEditing ? (
                                <div className="space-y-3">
                                  <input
                                    type="text"
                                    value={edu.school}
                                    onChange={(e) => updateEducation(edu.id, { school: e.target.value })}
                                    placeholder="School/University"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={edu.degree}
                                    onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                                    placeholder="Degree"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={edu.field}
                                    onChange={(e) => updateEducation(edu.id, { field: e.target.value })}
                                    placeholder="Field of Study"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                                  />
                                  <button
                                    onClick={() => removeEducation(edu.id)}
                                    className="text-red-500 text-sm"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <h3 className="font-semibold text-slate-900">{edu.degree}</h3>
                                  <p className="text-slate-600">{edu.school}</p>
                                  {edu.field && <p className="text-sm text-slate-500">{edu.field}</p>}
                                  <p className="text-sm text-slate-500">{edu.start_date} - {edu.end_date}</p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Skills Tab */}
            {activeTab === 'skills' && (
              <div className="space-y-6">
                {/* Technical Skills */}
                <div className="bg-white rounded-2xl border border-slate-100 p-6">
                  <h2 className="text-lg font-semibold text-slate-900 mb-4">Skills</h2>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill, i) => (
                      <span
                        key={i}
                        className="px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-sm font-medium flex items-center gap-2"
                      >
                        <Code className="w-4 h-4" />
                        {skill}
                        {isEditing && (
                          <button onClick={() => removeSkill(skill)} className="hover:text-red-500">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  {isEditing && (
                    <div className="flex gap-2 mt-4">
                      <input
                        type="text"
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                        placeholder="Add a skill (e.g., React, Node.js, Python)"
                        className="flex-1 px-4 py-2 border border-slate-200 rounded-xl"
                      />
                      <button onClick={addSkill} className="px-4 py-2 bg-blue-500 text-white rounded-xl">
                        Add
                      </button>
                    </div>
                  )}
                </div>

                {/* Languages */}
                <div className="bg-white rounded-2xl border border-slate-100 p-6">
                  <h2 className="text-lg font-semibold text-slate-900 mb-4">Languages</h2>
                  <div className="flex flex-wrap gap-2">
                    {languages.map((lang, i) => (
                      <span
                        key={i}
                        className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm flex items-center gap-2"
                      >
                        <Languages className="w-4 h-4" />
                        {lang}
                        {isEditing && (
                          <button onClick={() => setLanguages(languages.filter(l => l !== lang))} className="hover:text-red-500">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  {isEditing && (
                    <div className="flex gap-2 mt-4">
                      <input
                        type="text"
                        value={newLanguage}
                        onChange={(e) => setNewLanguage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && addLanguage()}
                        placeholder="Add a language (e.g., English, Hindi)"
                        className="flex-1 px-4 py-2 border border-slate-200 rounded-xl"
                      />
                      <button onClick={addLanguage} className="px-4 py-2 bg-blue-500 text-white rounded-xl">
                        Add
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Preferences Tab */}
            {activeTab === 'preferences' && (
              <div className="bg-white rounded-2xl border border-slate-100 p-6">
                <h2 className="text-lg font-semibold text-slate-900 mb-6">Job Preferences</h2>
                {isEditing ? (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Preferred Location</label>
                      <input
                        type="text"
                        value={formData.preferred_location}
                        onChange={(e) => setFormData({ ...formData, preferred_location: e.target.value })}
                        placeholder="e.g., San Francisco, Remote, India"
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Work Type</label>
                      <div className="grid grid-cols-3 gap-3">
                        {['remote', 'hybrid', 'onsite', 'any'].map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setFormData({ ...formData, work_type: type })}
                            className={`py-3 px-4 rounded-xl border text-sm font-medium capitalize transition-colors ${
                              formData.work_type === type
                                ? 'bg-blue-50 border-blue-500 text-blue-700'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Expected Salary (Annual)</label>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">Minimum</label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                            <input
                              type="number"
                              value={formData.preferred_salary_min}
                              onChange={(e) => setFormData({ ...formData, preferred_salary_min: e.target.value })}
                              placeholder="50,000"
                              className="w-full pl-8 pr-4 py-3 border border-slate-200 rounded-xl"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">Maximum</label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                            <input
                              type="number"
                              value={formData.preferred_salary_max}
                              onChange={(e) => setFormData({ ...formData, preferred_salary_max: e.target.value })}
                              placeholder="100,000"
                              className="w-full pl-8 pr-4 py-3 border border-slate-200 rounded-xl"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-slate-500">Preferred Location</p>
                      <p className="font-medium text-slate-900 mt-1">{profile.preferred_location || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Work Type</p>
                      <p className="font-medium text-slate-900 mt-1 capitalize">{profile.work_type || 'Any'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Expected Salary</p>
                      <p className="font-medium text-slate-900 mt-1">
                        {profile.preferred_salary_min && profile.preferred_salary_max
                          ? `$${(profile.preferred_salary_min / 1000).toFixed(0)}k - $${(profile.preferred_salary_max / 1000).toFixed(0)}k`
                          : 'Not specified'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Contact</h2>
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-slate-600">
                  <Mail className="w-5 h-5 text-slate-400" />
                  <span className="text-sm">{profile.email}</span>
                </div>
                {profile.phone && (
                  <div className="flex items-center gap-3 text-slate-600">
                    <Phone className="w-5 h-5 text-slate-400" />
                    <span className="text-sm">{profile.phone}</span>
                  </div>
                )}
                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 text-blue-600 hover:text-blue-700"
                  >
                    <Globe className="w-5 h-5" />
                    <span className="text-sm">{profile.website}</span>
                  </a>
                )}
              </div>
              {isEditing && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Phone number"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              )}
            </div>

            {/* Links */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Links</h2>
              {isEditing ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">LinkedIn</label>
                    <input
                      type="url"
                      value={formData.linkedin_url}
                      onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                      placeholder="https://linkedin.com/in/..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">GitHub</label>
                    <input
                      type="url"
                      value={formData.github_url}
                      onChange={(e) => setFormData({ ...formData, github_url: e.target.value })}
                      placeholder="https://github.com/..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Portfolio</label>
                    <input
                      type="url"
                      value={formData.portfolio_url}
                      onChange={(e) => setFormData({ ...formData, portfolio_url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {profile.linkedin_url && (
                    <a
                      href={profile.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                    >
                      <Linkedin className="w-5 h-5 text-blue-600" />
                      <span className="text-sm text-slate-700">LinkedIn</span>
                      <ExternalLink className="w-4 h-4 text-slate-400 ml-auto" />
                    </a>
                  )}
                  {profile.github_url && (
                    <a
                      href={profile.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                    >
                      <Github className="w-5 h-5 text-slate-900" />
                      <span className="text-sm text-slate-700">GitHub</span>
                      <ExternalLink className="w-4 h-4 text-slate-400 ml-auto" />
                    </a>
                  )}
                  {profile.portfolio_url && (
                    <a
                      href={profile.portfolio_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                    >
                      <ExternalLink className="w-5 h-5 text-slate-600" />
                      <span className="text-sm text-slate-700">Portfolio</span>
                      <ExternalLink className="w-4 h-4 text-slate-400 ml-auto" />
                    </a>
                  )}
                  {!profile.linkedin_url && !profile.github_url && !profile.portfolio_url && (
                    <p className="text-slate-500 text-sm">No links added yet</p>
                  )}
                </div>
              )}
            </div>

            {/* Resume */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Resume</h2>
              {profile.resume_url ? (
                <div className="space-y-3">
                  <a
                    href={profile.resume_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 hover:bg-emerald-100 transition-colors"
                  >
                    <FileText className="w-6 h-6" />
                    <div>
                      <p className="font-medium">View Resume</p>
                      <p className="text-xs text-emerald-600">Uploaded successfully</p>
                    </div>
                  </a>
                  {isEditing && (
                    <label className="block">
                      <span className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium cursor-pointer hover:bg-slate-200 inline-block">
                        Update Resume
                      </span>
                      <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden" />
                    </label>
                  )}
                </div>
              ) : (
                <label className="block border-2 border-dashed border-slate-200 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/50 transition-all">
                  <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                  <p className="text-sm text-slate-600 font-medium">Upload your resume</p>
                  <p className="text-xs text-slate-400 mt-1">PDF, DOC, or DOCX (max 5MB)</p>
                  <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden" />
                </label>
              )}
              {uploading && (
                <div className="mt-2 flex items-center justify-center gap-2 text-blue-600">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Uploading...</span>
                </div>
              )}
            </div>

            {/* AI Resume Analysis */}
            {profile.resume_url && (
              <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-6 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-5 h-5" />
                  <span className="font-medium">AI Resume Analysis</span>
                </div>
                <p className="text-sm text-emerald-100 mb-4">
                  Get AI-powered insights to improve your resume
                </p>
                <button className="w-full py-2.5 bg-white text-emerald-600 rounded-xl font-medium hover:bg-emerald-50 transition-colors">
                  Analyze Resume
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
