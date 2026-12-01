import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';

interface NotificationDisplayItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  type: string;
}

export const NotificationsPage: React.FC = () => {
  const { user, api } = useAuth();
  const [notifications, setNotifications] = useState<NotificationDisplayItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      if (!user) {
        if (active) {
          setNotifications([]);
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        const list = await api.notifications.list();
        if (!active) return;
        const mapped: NotificationDisplayItem[] = (Array.isArray(list) ? list : []).map((n: any) => ({
          id: n.id,
          title: n.title,
          message: n.body || n.message || '',
          createdAt: n.createdAt ? new Date(n.createdAt).toLocaleString() : '',
          isRead: Boolean(n.isRead),
          type: n.type || 'SYSTEM',
        }));
        setNotifications(mapped);
      } catch {
        if (active) setNotifications([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadNotifications();
    return () => {
      active = false;
    };
  }, [user, api]);

  const markRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
    try {
      await api.notifications.markAsRead(id);
    } catch {
      // Ignore transient errors
    }
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await api.notifications.markAllAsRead();
    } catch {
      // Ignore transient errors
    }
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 font-serif">
            அறிவிப்புகள் (Notifications)
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            கணக்கு புதுப்பிப்புகள் மற்றும் புதிய கதை வெளியீடுகள்
          </p>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            <CheckCheck className="h-4 w-4" />
            <span>அனைத்தையும் படித்ததாகக் குறிக்கவும்</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
          அறிவிப்புகள் ஏற்றப்படுகின்றன...
        </div>
      ) : notifications.length > 0 ? (
        <div className="divide-y divide-emerald-50 dark:divide-emerald-900/30 bg-white dark:bg-[#14231E] rounded-3xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markRead(n.id)}
              className={`p-5 flex items-start gap-4 transition-colors ${
                !n.isRead
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 cursor-pointer'
                  : ''
              }`}
            >
              <div
                className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                  !n.isRead
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-100 dark:bg-emerald-950/50 text-zinc-400'
                }`}
              >
                <Bell className="h-5 w-5" />
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    {n.title}
                  </h4>
                  <span className="text-xs text-zinc-400">{n.createdAt}</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {n.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title="அறிவிப்புகள் எதுவும் இல்லை"
          tamilTitle="No Notifications"
          description="புதிய அறிவிப்புகள் அல்லது கடவுச்சொல் புதுப்பிப்புகள் வரும்போது இங்கே காணலாம்."
        />
      )}
    </div>
  );
};

export default NotificationsPage;
