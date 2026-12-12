import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Mail,
  RefreshCw,
  Trash2,
  CheckCircle2,
  MessageSquare,
  Clock,
  Reply,
  AlertCircle,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'UNREAD' | 'READ' | 'REPLIED';
  createdAt: string;
}

export const AdminContactMessagesPage: React.FC = () => {
  const { api } = useAdminAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNREAD' | 'READ' | 'REPLIED'>('ALL');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const {
    data: messages = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<ContactMessageItem[]>({
    queryKey: ['admin', 'contact-messages', statusFilter],
    queryFn: () =>
      api.admin.listContactMessages(statusFilter === 'ALL' ? undefined : statusFilter),
  });

  const handleStatusChange = async (id: string, status: 'UNREAD' | 'READ' | 'REPLIED') => {
    setBusyId(id);
    setActionError(null);
    try {
      await api.admin.updateContactMessageStatus(id, status);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'contact-messages'] });
    } catch (err: any) {
      setActionError(err?.response?.data?.message || err?.message || 'நிலை மாற்ற முடியவில்லை.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setActionError(null);
    try {
      await api.admin.deleteContactMessage(id);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'contact-messages'] });
    } catch (err: any) {
      setActionError(err?.response?.data?.message || err?.message || 'செய்தியை நீக்க முடியவில்லை.');
    } finally {
      setBusyId(null);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'REPLIED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
          <Reply className="w-3 h-3" />
          Replied
        </span>
      );
    }
    if (status === 'READ') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold">
          <CheckCircle2 className="w-3 h-3" />
          Read
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
        <Clock className="w-3 h-3" />
        Unread
      </span>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#064E3B] text-white flex items-center justify-center shadow-sm shrink-0">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-gray-900 font-tamil">
              தொடர்பு செய்திகள் (Contact Messages)
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Messages submitted from the public Contact Us page
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(['ALL', 'UNREAD', 'READ', 'REPLIED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === tab
                  ? 'bg-[#064E3B] text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 border border-gray-200 text-center text-sm text-gray-500">
          ஏற்றுகிறது... (Loading messages...)
        </div>
      ) : isError ? (
        <div className="bg-rose-50 rounded-3xl p-8 border border-rose-200 text-center text-sm text-rose-700">
          செய்திகளைப் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.
        </div>
      ) : messages.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-dashed border-gray-300 text-center space-y-2">
          <MessageSquare className="w-10 h-10 text-gray-300 mx-auto" />
          <p className="text-sm font-bold text-gray-700 font-tamil">
            செய்திகள் எதுவும் இல்லை (No Contact Messages)
          </p>
          <p className="text-xs text-gray-500">
            Submissions from the Contact page will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-900 text-sm">{item.name}</span>
                    <span className="text-xs text-emerald-700 font-medium">&lt;{item.email}&gt;</span>
                    {statusBadge(item.status)}
                  </div>
                  <p className="text-xs font-semibold text-gray-700">
                    Subject: {item.subject || 'General Inquiry'}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span>{new Date(item.createdAt).toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF7EE] border border-amber-200/60 text-sm text-gray-800 whitespace-pre-wrap">
                {item.message}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                <div className="flex items-center gap-2">
                  {item.status !== 'READ' && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleStatusChange(item.id, 'READ')}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      Mark Read
                    </button>
                  )}
                  {item.status !== 'REPLIED' && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleStatusChange(item.id, 'REPLIED')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      Mark Replied
                    </button>
                  )}
                  <a
                    href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Re: ${item.subject || 'Kathaisolli Inquiry'}`)}`}
                    className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 text-xs font-bold transition-colors"
                  >
                    Reply via Email
                  </a>
                </div>

                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleDelete(item.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default AdminContactMessagesPage;
