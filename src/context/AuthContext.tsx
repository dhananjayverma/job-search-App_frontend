import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Profile } from '../lib/types';
import { apiRequest } from '../lib/api';
import { mapUserToProfile } from '../lib/mappers';

interface AuthContextType {
  session: { access_token: string; user: { id: string; email: string } } | null;
  user: { id: string; email: string } | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, role: 'job_seeker' | 'recruiter') => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'job_portal_token';
const PROFILE_KEY = 'job_portal_profile';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthContextType['session']>(null);
  const [user, setUser] = useState<AuthContextType['user']>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const storedProfile = localStorage.getItem(PROFILE_KEY);

    if (token && storedProfile) {
      try {
        const parsedProfile = JSON.parse(storedProfile) as Profile;
        setProfile(parsedProfile);
        setUser({ id: parsedProfile.id, email: parsedProfile.email });
        setSession({ access_token: token, user: { id: parsedProfile.id, email: parsedProfile.email } });
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(PROFILE_KEY);
      }
    }

    setLoading(false);
  }, []);

  const signUp = async (email: string, password: string, fullName: string, role: 'job_seeker' | 'recruiter') => {
    try {
      await apiRequest<{ token: string; user: any }>('/auth/register', {
        method: 'POST',
        body: { email, password, fullName, role },
      });

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const data = await apiRequest<{ token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      const mappedProfile = mapUserToProfile(data.user);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(PROFILE_KEY, JSON.stringify(mappedProfile));
      setProfile(mappedProfile);
      setUser({ id: mappedProfile.id, email: mappedProfile.email });
      setSession({ access_token: data.token, user: { id: mappedProfile.id, email: mappedProfile.email } });

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(PROFILE_KEY);
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || !profile) return { error: new Error('Not authenticated') };

      const payload: Record<string, unknown> = {};
      const put = (key: string, value: unknown) => {
        if (value !== undefined) payload[key] = value;
      };

      put('fullName', updates.full_name);
      put('bio', updates.bio);
      put('phone', updates.phone);
      put('location', updates.location);
      put('headline', updates.bio);
      put('skills', updates.skills);
      put('achievements', updates.achievements || []);
      put('experience', updates.experience || []);
      put('education', updates.education || []);
      put('languages', updates.languages || []);
      put('linkedinUrl', updates.linkedin_url);
      put('githubUrl', updates.github_url);
      put('portfolioUrl', updates.portfolio_url);
      put('resumeUrl', updates.resume_url);

      const userData = await apiRequest<any>('/auth/me', {
        method: 'PATCH',
        body: payload,
        token,
      });

      const mapped = mapUserToProfile(userData);
      setProfile(mapped);
      localStorage.setItem(PROFILE_KEY, JSON.stringify(mapped));
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const refreshProfile = async () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) return;
      const userData = await apiRequest<any>('/auth/me', { token });
      const mapped = mapUserToProfile(userData);
      setProfile(mapped);
      localStorage.setItem(PROFILE_KEY, JSON.stringify(mapped));
    } catch {
      // ignore refresh errors to avoid blocking UI
    }
  };

  const value = {
    session,
    user,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
