import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase, Notification } from '../lib/supabase';
import {
  Bell,
  MessageSquare,
  Briefcase,
  Calendar,
  Eye,
  Star,
  Users,
  Heart,
  Check,
  CheckCheck,
  Settings,
  Trash2,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

export default function NotificationsPage() {
  const { profile } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (profile) {
      fetchNotifications();
      setupRealtime();
    }
  }, [profile, filter]);

  const fetchNotifications = async () => {
    if (!profile) return;

    setLoading(true);
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false });

    if (filter === 'unread') {
      query = query.eq('is_read', false);
    }

    const { data } = await query;
    setNotifications((data as Notification[]) || []);
    setLoading(false);
  };

  const setupRealtime = () => {
    if (!profile) return;

    supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${profile.id}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev]);
        }
      )
      .subscribe();
  };

  const markAsRead = async (id: string) => {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    setNotifications(
      notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      )
    );
  };

  const markAllAsRead = async () => {
    if (!profile) return;

    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', profile.id)
      .eq('is_read', false);
    fetchNotifications();
  };

  const deleteNotification = async (id: string) => {
    await supabase
      .from('notifications')
      .delete()
      .eq('id', id);
    setNotifications(notifications.filter((n) => n.id !== id));
  };

  const getNotificationIcon = (type: string) => {
    const icons: Record<string, typeof Bell> = {
      new_message: MessageSquare,
      application_update: Briefcase,
      profile_view: Eye,
      interview_scheduled: Calendar,
      job_match: Star,
      job_alert: Bell,
      post_like: Heart,
      post_comment: MessageSquare,
      new_follower: Users,
    };
    return icons[type] || Bell;
  };

  const getNotificationColor = (type: string) => {
    const colors: Record<string, string> = {
      new_message: 'bg-blue-500',
      application_update: 'bg-emerald-500',
      profile_view: 'bg-purple-500',
      interview_scheduled: 'bg-amber-500',
      job_match: 'bg-pink-500',
      job_alert: 'bg-cyan-500',
      post_like: 'bg-red-500',
      post_comment: 'bg-indigo-500',
      new_follower: 'bg-teal-500',
    };
    return colors[type] || 'bg-slate-500';
  };

  const getNotificationLink = (notification: Notification) => {
    const data = notification.data as any;
    switch (notification.type) {
      case 'new_message':
        return '/messages';
      case 'application_update':
        return '/applications';
      case 'profile_view':
        return '/profile';
      case 'interview_scheduled':
        return '/applications';
      case 'job_match':
      case 'job_alert':
        return data?.job_id ? `/jobs/${data.job_id}` : '/jobs';
      default:
        return '#';
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">Notifications</h1>
            <p className="text-slate-600 mt-1">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as 'all' | 'unread')}
              className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
            </select>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg text-sm font-medium"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl p-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-slate-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-2/3" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No notifications</h3>
            <p className="text-slate-500">
              {filter === 'unread' ? 'You have no unread notifications' : "You're all caught up!"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => {
              const Icon = getNotificationIcon(notification.type);
              const color = getNotificationColor(notification.type);

              return (
                <div
                  key={notification.id}
                  className={`bg-white rounded-2xl border transition-all ${
                    notification.is_read
                      ? 'border-slate-100'
                      : 'border-blue-200 shadow-sm shadow-blue-100'
                  }`}
                >
                  <Link
                    to={getNotificationLink(notification)}
                    onClick={() => !notification.is_read && markAsRead(notification.id)}
                    className="flex items-start gap-4 p-4"
                  >
                    <div className={`w-12 h-12 ${color} rounded-full flex items-center justify-center shrink-0`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className={`font-medium ${notification.is_read ? 'text-slate-700' : 'text-slate-900'}`}>
                            {notification.title}
                          </p>
                          <p className={`text-sm ${notification.is_read ? 'text-slate-500' : 'text-slate-600'}`}>
                            {notification.message}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2.5 h-2.5 bg-blue-500 rounded-full shrink-0 mt-2" />
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </Link>
                  <div className="border-t border-slate-100 px-4 py-2 flex justify-end">
                    <button
                      onClick={() => deleteNotification(notification.id)}
                      className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
