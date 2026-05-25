import { useEffect, useState } from 'react';
import { UploadCloud, Plus, Trash2, FileText, Sparkles, Briefcase, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../lib/api';

const TOKEN_KEY = 'job_portal_token';

type ExperienceItem = {
  title: string;
  company: string;
  duration: string;
  description: string;
};

type EducationItem = {
  institute: string;
  degree: string;
  year: string;
  description: string;
};

export default function ProfilePage() {
  const { profile, updateProfile, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [languagesInput, setLanguagesInput] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [achievementsText, setAchievementsText] = useState('');
  const [experience, setExperience] = useState<ExperienceItem[]>([]);
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [resumeUrl, setResumeUrl] = useState('');

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setBio(profile.bio || '');
    setLocation(profile.location || '');
    setPhone(profile.phone || '');
    setSkills(profile.skills || []);
    setLanguages(profile.languages || []);
    setLinkedin(profile.linkedin_url || '');
    setGithub(profile.github_url || '');
    setPortfolio(profile.portfolio_url || '');
    setAchievementsText((profile.achievements || []).join('\n'));
    setExperience((profile.experience as ExperienceItem[]) || []);
    setEducation((profile.education as EducationItem[]) || []);
    setResumeUrl(profile.resume_url || '');

    const hasProfileData = !!(
      profile.full_name ||
      profile.bio ||
      profile.location ||
      profile.phone ||
      (profile.skills && profile.skills.length) ||
      (profile.languages && profile.languages.length) ||
      (profile.experience && profile.experience.length) ||
      (profile.education && profile.education.length) ||
      profile.resume_url
    );
    if (hasProfileData) setIsViewMode(true);
  }, [profile]);

  if (!profile) return <div className="p-8">No profile loaded.</div>;

  const addSkills = () => {
    const values = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (!values.length) return;
    setSkills(Array.from(new Set([...skills, ...values])));
    setSkillsInput('');
  };

  const removeSkill = (skill: string) => setSkills(skills.filter((s) => s !== skill));

  const addLanguages = () => {
    const values = languagesInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (!values.length) return;
    setLanguages(Array.from(new Set([...languages, ...values])));
    setLanguagesInput('');
  };

  const removeLanguage = (lang: string) => setLanguages(languages.filter((s) => s !== lang));

  const addExperience = () => {
    setExperience((prev) => [...prev, { title: '', company: '', duration: '', description: '' }]);
  };

  const addEducation = () => {
    setEducation((prev) => [...prev, { institute: '', degree: '', year: '', description: '' }]);
  };

  const save = async () => {
    setSaving(true);
    const achievements = achievementsText.split('\n').map((a) => a.trim()).filter(Boolean);

    const { error } = await updateProfile({
      full_name: fullName,
      bio,
      location,
      phone,
      skills,
      languages,
      linkedin_url: linkedin,
      github_url: github,
      portfolio_url: portfolio,
      achievements,
      experience: experience as any,
      education: education as any,
    });

    setSaving(false);
    if (error) {
      alert(error.message || 'Failed to save profile');
      return;
    }

    await refreshProfile();
    setIsViewMode(true);
    alert('Profile updated successfully');
  };

  const deleteProfileData = async () => {
    const ok = window.confirm('Delete profile details? This will clear your saved profile data.');
    if (!ok) return;

    setSaving(true);
    const { error } = await updateProfile({
      full_name: '',
      bio: '',
      location: '',
      phone: '',
      skills: [],
      languages: [],
      linkedin_url: '',
      github_url: '',
      portfolio_url: '',
      achievements: [],
      experience: [] as any,
      education: [] as any,
      resume_url: '',
    });
    setSaving(false);

    if (error) {
      alert(error.message || 'Failed to clear profile');
      return;
    }

    setFullName('');
    setBio('');
    setLocation('');
    setPhone('');
    setSkills([]);
    setLanguages([]);
    setLinkedin('');
    setGithub('');
    setPortfolio('');
    setAchievementsText('');
    setExperience([]);
    setEducation([]);
    setResumeUrl('');
    setIsViewMode(false);
    await refreshProfile();
    alert('Profile data deleted');
  };

  const uploadResume = async (file: File) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return alert('Please login again');

    setUploadingResume(true);
    try {
      const body = new FormData();
      body.append('resume', file);

      const response = await fetch(`${API_BASE_URL}/auth/me/resume`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });

      if (!response.ok) {
        let message = 'Resume upload failed';
        try {
          const err = await response.json();
          if (err?.error) message = err.error;
        } catch {
          // ignore parse errors
        }
        return alert(message);
      }

      const data = await response.json();
      setResumeUrl(data?.resumeUrl || '');
      alert('Resume uploaded successfully');
    } finally {
      setUploadingResume(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f7fb] p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Job Seeker Profile</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Build Your Professional Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Keep your profile updated so recruiters can find and shortlist you faster.</p>

        {isViewMode ? (
          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Saved Profile</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">{fullName || 'Your Profile'}</h2>
                <p className="mt-1 text-sm text-slate-500">Keep this updated to improve recruiter visibility.</p>
              </div>
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-100"
                >
                  View Resume
                </a>
              )}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Location</p>
                <p className="mt-1 font-semibold text-slate-900">{location || 'Not set'}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Phone</p>
                <p className="mt-1 font-semibold text-slate-900">{phone || 'Not set'}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Experience</p>
                <p className="mt-1 font-semibold text-slate-900">{experience.length} entries</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">Education</p>
                <p className="mt-1 font-semibold text-slate-900">{education.length} entries</p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-900">Professional Summary</p>
              <p className="mt-2 whitespace-pre-line text-slate-700">{bio || 'No summary added yet.'}</p>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-900">Skills</p>
                {skills.length ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span key={skill} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">{skill}</span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">No skills added.</p>
                )}
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-900">Languages</p>
                {languages.length ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {languages.map((lang) => (
                      <span key={lang} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{lang}</span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">No languages added.</p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => setIsViewMode(false)} className="rounded-xl bg-teal-700 px-5 py-2.5 font-medium text-white hover:bg-teal-800">Edit Profile</button>
              <button onClick={deleteProfileData} disabled={saving} className="rounded-xl bg-rose-600 px-5 py-2.5 font-medium text-white hover:bg-rose-700 disabled:opacity-60">Delete Profile Data</button>
            </div>
          </div>
        ) : (
        <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-6 mt-6">
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4">Basic Details</h2>
              <div className="space-y-3">
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" />
                <textarea className="w-full border border-slate-200 rounded-lg px-3 py-2 min-h-24" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Professional summary" />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" />
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4">Skills & Languages</h2>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input className="flex-1 border border-slate-200 rounded-lg px-3 py-2" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} placeholder="Add skills (comma separated)" />
                  <button onClick={addSkills} className="px-3 py-2 rounded-lg bg-teal-700 text-white"><Plus className="w-4 h-4" /></button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span key={skill} className="inline-flex items-center gap-1 rounded-full bg-teal-50 text-teal-700 px-3 py-1 text-sm">{skill}<button onClick={() => removeSkill(skill)}><Trash2 className="w-3 h-3" /></button></span>
                  ))}
                </div>

                <div className="flex gap-2 mt-2">
                  <input className="flex-1 border border-slate-200 rounded-lg px-3 py-2" value={languagesInput} onChange={(e) => setLanguagesInput(e.target.value)} placeholder="Add languages (comma separated)" />
                  <button onClick={addLanguages} className="px-3 py-2 rounded-lg bg-teal-700 text-white"><Plus className="w-4 h-4" /></button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {languages.map((lang) => (
                    <span key={lang} className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-3 py-1 text-sm">{lang}<button onClick={() => removeLanguage(lang)}><Trash2 className="w-3 h-3" /></button></span>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4 inline-flex items-center gap-2"><Briefcase className="w-4 h-4 text-teal-700" /> Experience</h2>
              <div className="space-y-3">
                {experience.map((item, i) => (
                  <div key={`exp-${i}`} className="border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input className="border border-slate-200 rounded-lg px-3 py-2" placeholder="Role" value={item.title} onChange={(e) => setExperience((prev) => prev.map((x, idx) => idx === i ? { ...x, title: e.target.value } : x))} />
                      <input className="border border-slate-200 rounded-lg px-3 py-2" placeholder="Company" value={item.company} onChange={(e) => setExperience((prev) => prev.map((x, idx) => idx === i ? { ...x, company: e.target.value } : x))} />
                    </div>
                    <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Duration (e.g. Jan 2022 - Present)" value={item.duration} onChange={(e) => setExperience((prev) => prev.map((x, idx) => idx === i ? { ...x, duration: e.target.value } : x))} />
                    <textarea className="w-full border border-slate-200 rounded-lg px-3 py-2 min-h-20" placeholder="Work summary" value={item.description} onChange={(e) => setExperience((prev) => prev.map((x, idx) => idx === i ? { ...x, description: e.target.value } : x))} />
                    <button onClick={() => setExperience((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-600 text-sm inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove</button>
                  </div>
                ))}
                <button onClick={addExperience} className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 inline-flex items-center gap-2"><Plus className="w-4 h-4" /> Add Experience</button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4 inline-flex items-center gap-2"><GraduationCap className="w-4 h-4 text-teal-700" /> Education</h2>
              <div className="space-y-3">
                {education.map((item, i) => (
                  <div key={`edu-${i}`} className="border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input className="border border-slate-200 rounded-lg px-3 py-2" placeholder="Institute" value={item.institute} onChange={(e) => setEducation((prev) => prev.map((x, idx) => idx === i ? { ...x, institute: e.target.value } : x))} />
                      <input className="border border-slate-200 rounded-lg px-3 py-2" placeholder="Degree" value={item.degree} onChange={(e) => setEducation((prev) => prev.map((x, idx) => idx === i ? { ...x, degree: e.target.value } : x))} />
                    </div>
                    <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Year" value={item.year} onChange={(e) => setEducation((prev) => prev.map((x, idx) => idx === i ? { ...x, year: e.target.value } : x))} />
                    <textarea className="w-full border border-slate-200 rounded-lg px-3 py-2 min-h-20" placeholder="Education summary" value={item.description} onChange={(e) => setEducation((prev) => prev.map((x, idx) => idx === i ? { ...x, description: e.target.value } : x))} />
                    <button onClick={() => setEducation((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-600 text-sm inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove</button>
                  </div>
                ))}
                <button onClick={addEducation} className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 inline-flex items-center gap-2"><Plus className="w-4 h-4" /> Add Education</button>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-3 inline-flex items-center gap-2"><FileText className="w-4 h-4 text-teal-700" /> Resume</h2>
              <label className="flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-xl px-3 py-4 cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
                <UploadCloud className="w-4 h-4" /> {uploadingResume ? 'Uploading...' : 'Upload Resume (PDF/DOC)'}
                <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && uploadResume(e.target.files[0])} />
              </label>
              {resumeUrl && (
                <a href={resumeUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-teal-700 hover:underline">View current resume</a>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-3 inline-flex items-center gap-2"><Sparkles className="w-4 h-4 text-teal-700" /> Achievements</h2>
              <textarea
                className="w-full border border-slate-200 rounded-lg px-3 py-2 min-h-32"
                placeholder="One achievement per line\nExample: Increased sales by 40%"
                value={achievementsText}
                onChange={(e) => setAchievementsText(e.target.value)}
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-3">Links</h2>
              <div className="space-y-2">
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="LinkedIn URL" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} />
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="GitHub URL" value={github} onChange={(e) => setGithub(e.target.value)} />
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="Portfolio URL" value={portfolio} onChange={(e) => setPortfolio(e.target.value)} />
              </div>
            </div>

            <button onClick={save} disabled={saving} className="w-full bg-teal-700 hover:bg-teal-800 text-white py-3 rounded-xl font-semibold">
              {saving ? 'Saving Profile...' : 'Save Profile'}
            </button>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
