import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AppNotification, NotificationCategory } from '../types/database';

const CATEGORY_STYLES: Record<NotificationCategory, string> = {
  urgent: 'bg-rose-100 text-rose-800',
  relief_update: 'bg-teal-100 text-teal-800',
  story: 'bg-emerald-100 text-emerald-800',
  policy: 'bg-indigo-100 text-indigo-800',
  update: 'bg-slate-100 text-slate-700',
};

const LOCAL_READ_KEY = 'iboy_care_read_notifications';

function getLocalReadIds(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_READ_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [localReadIds, setLocalReadIds] = useState<string[]>(getLocalReadIds);

  const loadNotifications = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setItems(data as AppNotification[]);
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const isRead = (n: AppNotification) =>
    user ? (n.read_by || []).includes(user.id) : localReadIds.includes(n.id);

  const unreadCount = items.filter((n) => !isRead(n)).length;

  const markRead = async (n: AppNotification) => {
    if (isRead(n)) return;
    if (user) {
      const updated = [...(n.read_by || []), user.id];
      await supabase.from('notifications').update({ read_by: updated }).eq('id', n.id);
      setItems((prev) => prev.map((item) => (item.id === n.id ? { ...item, read_by: updated } : item)));
    } else {
      const updated = [...localReadIds, n.id];
      setLocalReadIds(updated);
      localStorage.setItem(LOCAL_READ_KEY, JSON.stringify(updated));
    }
  };

  const markAllRead = async () => {
    const unread = items.filter((n) => !isRead(n));
    if (user) {
      await Promise.all(
        unread.map((n) =>
          supabase
            .from('notifications')
            .update({ read_by: [...(n.read_by || []), user.id] })
            .eq('id', n.id)
        )
      );
      setItems((prev) =>
        prev.map((n) => ((n.read_by || []).includes(user.id) ? n : { ...n, read_by: [...(n.read_by || []), user.id] }))
      );
    } else {
      const updated = Array.from(new Set([...localReadIds, ...items.map((n) => n.id)]));
      setLocalReadIds(updated);
      localStorage.setItem(LOCAL_READ_KEY, JSON.stringify(updated));
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          loadNotifications();
        }}
        className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
        aria-label="Updates & Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center px-1">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed md:absolute right-3 md:right-0 top-16 md:top-12 w-[calc(100vw-1.5rem)] max-w-sm rounded-2xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">Updates &amp; Alerts</span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs text-brand-700 hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">No updates yet.</p>
            ) : (
              items.map((n) => {
                const read = isRead(n);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markRead(n)}
                    className={`w-full text-left p-3.5 hover:bg-slate-50 transition ${
                      read ? 'opacity-70' : 'bg-brand-50/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          CATEGORY_STYLES[n.category] || CATEGORY_STYLES.update
                        }`}
                      >
                        {n.category.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.body}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
