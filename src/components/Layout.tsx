import { useState, ReactNode, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  Home,
  Briefcase,
  MessageSquare,
  Bell,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Building2,
  Users,
  BarChart3,
  Plus,
  Moon,
  Sun,
  ChevronDown,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

type NavLinkItem = {
  icon: LucideIcon;
  label: string;
  path: string;
  badge?: number;
};

export default function Layout({ children }: LayoutProps) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true' ||
        (!localStorage.getItem('darkMode') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const loadCounts = async () => {
    if (!profile?.id) return;

    try {
      const notifications = await apiRequest<any[]>(
        `/notifications?userId=${profile.id}&unread=true`
      );
      setUnreadNotifications(notifications.length);
    } catch {
      setUnreadNotifications(0);
    }

    try {
      const conversations = await apiRequest<any[]>(
        `/messages/conversations?userId=${profile.id}`
      );

      let unreadCount = 0;
      await Promise.all(
        conversations.map(async (conversation) => {
          const messages = await apiRequest<any[]>(
            `/messages/conversations/${conversation._id}`
          );
          unreadCount += messages.filter(
            (message) =>
              !message.isRead &&
              ((typeof message.senderId === 'string' && message.senderId !== profile.id) ||
                (typeof message.senderId === 'object' &&
                  message.senderId?._id &&
                  message.senderId._id !== profile.id))
          ).length;
        })
      );
      setUnreadMessages(unreadCount);
    } catch {
      setUnreadMessages(0);
    }
  };

  useEffect(() => {
    loadCounts();

    const handleRefresh = () => {
      loadCounts();
    };
    window.addEventListener('counts:refresh', handleRefresh);

    return () => {
      window.removeEventListener('counts:refresh', handleRefresh);
    };
  }, [profile?.id, location.pathname]);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    localStorage.setItem('darkMode', (!darkMode).toString());
    document.documentElement.classList.toggle('dark', !darkMode);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const jobSeekerLinks: NavLinkItem[] = [
    { icon: Home, label: 'Dashboard', path: '/dashboard' },
    { icon: Briefcase, label: 'Find Jobs', path: '/jobs' },
    { icon: Briefcase, label: 'Applications', path: '/applications' },
    { icon: MessageSquare, label: 'Messages', path: '/messages', badge: unreadMessages },
    { icon: Bell, label: 'Notifications', path: '/notifications', badge: unreadNotifications },
    { icon: User, label: 'Profile', path: '/profile' },
  ];

  const recruiterLinks: NavLinkItem[] = [
    { icon: Home, label: 'Dashboard', path: '/dashboard' },
    { icon: Briefcase, label: 'My Jobs', path: '/my-jobs' },
    { icon: Plus, label: 'Post Job', path: '/post-job' },
    { icon: Users, label: 'Applicants', path: '/applicants' },
    { icon: MessageSquare, label: 'Messages', path: '/messages', badge: unreadMessages },
    { icon: Bell, label: 'Notifications', path: '/notifications', badge: unreadNotifications },
    { icon: Building2, label: 'Company', path: '/company' },
    { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  ];

  const adminLinks: NavLinkItem[] = [
    { icon: Home, label: 'Dashboard', path: '/dashboard' },
    { icon: Users, label: 'Users', path: '/admin/users' },
    { icon: Building2, label: 'Companies', path: '/admin/companies' },
    { icon: Briefcase, label: 'Jobs', path: '/admin/jobs' },
    { icon: BarChart3, label: 'Analytics', path: '/admin/analytics' },
    { icon: Settings, label: 'Settings', path: '/admin/settings' },
  ];

  const links = profile?.role === 'admin' ? adminLinks :
                profile?.role === 'recruiter' ? recruiterLinks :
                jobSeekerLinks;

  const roleLabel = profile?.role === 'recruiter' ? 'Recruiter' :
    profile?.role === 'admin' ? 'Admin' : 'Job Seeker';
  const displayName = profile?.full_name || profile?.email?.split('@')[0] || 'User';

  return (
    <div className={`app-frame min-h-screen bg-[#eef3f9] text-slate-900 ${darkMode ? 'dark' : ''}`}>
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 z-50 flex items-center justify-between px-4">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-teal-700 rounded-lg flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold text-slate-900 dark:text-white">TalentDesk</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            )}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-[276px] bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 z-40 transform transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center px-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-teal-700 to-cyan-700">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/20 shadow-sm">
              <Briefcase className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-base font-bold leading-5 text-white">TalentDesk</span>
              <span className="block truncate text-[11px] font-medium text-teal-100">Hiring workspace</span>
            </div>
          </Link>
        </div>

        <div className="flex flex-col h-[calc(100vh-4rem)] bg-gradient-to-b from-white to-slate-50 dark:from-slate-950 dark:to-slate-900">
          <div className="flex-1 overflow-y-auto py-4">
            {/* Search */}
            <div className="mb-5 px-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/15 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1 px-3">
              {links.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-teal-700 to-cyan-700 text-white font-semibold shadow-sm dark:from-teal-600 dark:to-cyan-600'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-white hover:text-slate-950 hover:shadow-sm dark:hover:bg-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="truncate">{link.label}</span>
                    {link.badge && link.badge > 0 && (
                      <span className={`ml-auto min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-amber-500 text-white'
                      }`}>
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* User Section */}
          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                <img
                  src={profile?.avatar_url || `https://ui-avatars.com/api/?name=${displayName}&background=0f766e&color=fff`}
                  alt={displayName}
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {roleLabel}
                  </p>
                </div>
                <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
              </button>

              {showUserMenu && (
                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-slate-900 rounded-lg shadow-xl border border-slate-200 dark:border-slate-800 py-2">
                  <Link
                    to="/profile"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-3 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <User className="w-4 h-4" />
                    <span>View Profile</span>
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-3 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </Link>
                  <button
                    onClick={toggleDarkMode}
                    className="flex items-center gap-3 w-full px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                  </button>
                  <hr className="my-2 border-slate-200 dark:border-slate-800" />
                  <button
                    onClick={handleSignOut}
                    className="flex items-center gap-3 w-full px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-h-screen pt-16 lg:ml-[276px] lg:pt-0">
        <div className="hidden h-[68px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 shadow-[0_1px_0_rgba(15,23,42,0.03)] backdrop-blur dark:border-slate-800 dark:bg-slate-950 lg:flex">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">{roleLabel}</p>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">
              {location.pathname === '/dashboard' ? 'Overview and activity' :
               location.pathname.startsWith('/jobs') ? 'Browse and manage opportunities' :
               location.pathname.startsWith('/applications') ? 'Track application progress' :
               location.pathname.startsWith('/messages') ? 'Conversations and recruiter replies' :
               'Workspace'}
            </p>
          </div>

          <div className="flex flex-1 items-center justify-end gap-3">
            <div className="relative hidden w-full max-w-sm xl:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/15 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <button
              onClick={toggleDarkMode}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <Link
              to="/notifications"
              className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500 dark:border-slate-950" />
              )}
            </Link>
          </div>
        </div>
        {children}
      </main>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
