import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Briefcase, Mail, Lock, Eye, EyeOff, User, ArrowRight, Loader2, CheckCircle } from 'lucide-react';

type Role = 'job_seeker' | 'recruiter';

export default function SignupPage() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<'role' | 'details'>('role');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role);
    setStep('details');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!selectedRole) {
      setError('Please select a role');
      return;
    }

    setLoading(true);

    const { error } = await signUp(formData.email, formData.password, formData.fullName, selectedRole);

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      navigate('/login', {
        replace: true,
        state: { signupSuccess: 'Account created successfully. Please login to continue.' },
      });
    }
  };

  return (
    <div className="auth-page min-h-screen bg-[#f6f7f9] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden min-h-screen overflow-hidden bg-slate-950 lg:block">
        <img
          src="https://images.pexels.com/photos/3184436/pexels-photo-3184436.jpeg?auto=compress&cs=tinysrgb&w=1400"
          alt="People collaborating at work"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-slate-950/45" />
        <div className="relative flex h-full items-end p-12 text-white">
          <div className="max-w-xl">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-amber-200">Built for both sides</p>
            <h1 className="text-5xl font-bold leading-tight">One account for search, hiring, and follow-up.</h1>
            <p className="mt-5 max-w-lg text-lg text-white/75">
              Choose your role and start with the tools that match your next move.
            </p>
          </div>
        </div>
      </div>

      <div className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-8 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="mb-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-700">
              <Briefcase className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-xl font-bold leading-5 text-slate-950">TalentDesk</p>
              <p className="hidden text-sm text-slate-500 sm:block">Hiring workspace</p>
            </div>
          </Link>

          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Get started</p>
            <h2 className="mt-3 text-3xl font-bold text-slate-950">
              Create your TalentDesk account
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-teal-700 hover:text-teal-800">
                Sign in
              </Link>
            </p>
          </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {/* Step indicator */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step === 'role' ? 'bg-teal-700 text-white' : 'bg-emerald-600 text-white'
              }`}>
                {step === 'details' ? <CheckCircle className="w-5 h-5" /> : '1'}
              </div>
              <div className={`w-16 h-1 ${step === 'details' ? 'bg-emerald-600' : 'bg-slate-200'}`} />
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step === 'details' ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-500'
              }`}>
                2
              </div>
            </div>
          </div>

          {step === 'role' ? (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-slate-900 text-center mb-6">
                What brings you here?
              </h3>

              <button
                onClick={() => handleRoleSelect('job_seeker')}
                className="group flex w-full items-center gap-4 rounded-lg border-2 border-slate-200 p-4 text-left transition-all hover:border-teal-700 hover:bg-teal-50/50"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-100">
                  <User className="w-6 h-6 text-emerald-600" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-slate-900 group-hover:text-teal-800">
                    I'm looking for a job
                  </p>
                  <p className="text-sm text-slate-500">
                    Browse opportunities and connect with recruiters
                  </p>
                </div>
              </button>

              <button
                onClick={() => handleRoleSelect('recruiter')}
                className="group flex w-full items-center gap-4 rounded-lg border-2 border-slate-200 p-4 text-left transition-all hover:border-teal-700 hover:bg-teal-50/50"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-100">
                  <Briefcase className="w-6 h-6 text-teal-700" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-slate-900 group-hover:text-teal-800">
                    I'm hiring talent
                  </p>
                  <p className="text-sm text-slate-500">
                    Post jobs and find qualified candidates
                  </p>
                </div>
              </button>

              <div className="mt-6">
                <Link
                  to="/login"
                  className="block text-center text-sm text-slate-600 hover:text-teal-700"
                >
                  Already have an account? Sign in
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <button
                type="button"
                onClick={() => setStep('role')}
                className="mb-4 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                Back to role selection
              </button>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="block w-full rounded-lg border border-slate-200 py-3 pl-11 pr-4 transition-shadow focus:border-teal-700 focus:ring-2 focus:ring-teal-600/20"
                    placeholder="John Doe"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-2">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="block w-full rounded-lg border border-slate-200 py-3 pl-11 pr-4 transition-shadow focus:border-teal-700 focus:ring-2 focus:ring-teal-600/20"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="block w-full rounded-lg border border-slate-200 py-3 pl-11 pr-12 transition-shadow focus:border-teal-700 focus:ring-2 focus:ring-teal-600/20"
                    placeholder="Create a password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700 mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="block w-full rounded-lg border border-slate-200 py-3 pl-11 pr-4 transition-shadow focus:border-teal-700 focus:ring-2 focus:ring-teal-600/20"
                    placeholder="Confirm your password"
                  />
                </div>
              </div>

              <div className="flex items-start">
                <input
                  type="checkbox"
                  required
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span className="ml-2 text-sm text-slate-600">
                  I agree to the{' '}
                  <Link to="/terms" className="text-teal-700 hover:text-teal-800">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-teal-700 hover:text-teal-800">
                    Privacy Policy
                  </Link>
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Create account
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
        </div>
      </div>

    </div>
  );
}
