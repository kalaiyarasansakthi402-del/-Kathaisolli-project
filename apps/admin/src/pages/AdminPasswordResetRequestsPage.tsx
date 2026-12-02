import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyRound,
  Check,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  AlertCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

type ResetRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface PasswordResetRequestItem {
  id: string;
  userId: string | null;
  username: string;
  email: string;
  displayName: string | null;
  reason: string;
  status: ResetRequestStatus;
  requestedAt: string;
  reviewedAt: string | null;
  reviewedById: string | null;
  reviewNote: string | null;
}

interface ResetStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

function StatusBadge({ status }: { status: ResetRequestStatus }) {
  if (status === 'APPROVED') {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        APPROVED
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-rose-100 text-rose-800 border border-rose-200">
        <XCircle className="w-3 h-3" />
        REJECTED
      </span>
    );
  }
  return (
    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-amber-100 text-amber-800 border border-amber-200">
      <Clock className="w-3 h-3" />
      PENDING
    </span>
  );
}

export const AdminPasswordResetRequestsPage: React.FC = () => {
  const { api } = useAdminAuth();

  const [statusFilter, setStatusFilter] = useState<'ALL' | ResetRequestStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<PasswordResetRequestItem[]>([]);
  const [stats, setStats] = useState<ResetStats>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] = useState<{
    type: 'APPROVE' | 'REJECT' | 'DELETE';
    item: PasswordResetRequestItem;
  } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.admin.listPasswordResetRequests(statusFilter);
      setItems(res.items || []);
      if (res.stats) {
        setStats(res.stats);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to load password reset requests.';
      setError(Array.isArray(msg) ? msg.join(' ') : msg);
    } finally {
      setLoading(false);
    }
  }, [api, statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.username.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q),
    );
  }, [items, searchQuery]);

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, item } = confirmAction;

    try {
      setProcessingId(item.id);
      setError(null);
      setNotice(null);

      if (type === 'APPROVE') {
        const res = await api.admin.approvePasswordResetRequest(item.id, reviewNote.trim() || undefined);
        setNotice(res.message || `Approved password reset request for ${item.username}.`);
      } else if (type === 'REJECT') {
        const res = await api.admin.rejectPasswordResetRequest(item.id, reviewNote.trim() || undefined);
        setNotice(res.message || `Rejected password reset request for ${item.username}.`);
      } else {
        const res = await api.admin.deletePasswordResetRequest(item.id);
        setNotice(res.message || `Deleted approved password reset request for ${item.username}.`);
      }

      setConfirmAction(null);
      setReviewNote('');
      await loadRequests();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        `Unable to ${type.toLowerCase()} this password reset request.`;
      setError(Array.isArray(msg) ? msg.join(' ') : msg);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-[#064E3B] text-xs font-bold mb-2">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Admin Security Review</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#064E3B]">
            Password Reset Requests
          </h1>
          <p className="text-sm font-tamil text-zinc-600 mt-0.5">
            கடவுச்சொல் மீட்டமைப்பு கோரிக்கைகள் — Approve or reject pending user reset requests
          </p>
        </div>

        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-emerald-200 text-[#064E3B] hover:bg-emerald-50 text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            key: 'ALL' as const,
            label: 'Total Requests',
            value: stats.total,
            accent: 'border-emerald-200 bg-white text-[#064E3B]',
            badge: 'bg-emerald-50 text-[#064E3B]',
          },
          {
            key: 'PENDING' as const,
            label: 'Pending Requests',
            value: stats.pending,
            accent: 'border-amber-200 bg-white text-amber-800',
            badge: 'bg-amber-50 text-amber-700',
          },
          {
            key: 'APPROVED' as const,
            label: 'Approved Requests',
            value: stats.approved,
            accent: 'border-emerald-300 bg-white text-emerald-800',
            badge: 'bg-emerald-50 text-emerald-700',
          },
          {
            key: 'REJECTED' as const,
            label: 'Rejected Requests',
            value: stats.rejected,
            accent: 'border-rose-200 bg-white text-rose-800',
            badge: 'bg-rose-50 text-rose-700',
          },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setStatusFilter(card.key)}
            className={`text-left p-4 sm:p-5 rounded-2xl border shadow-sm transition-all hover:shadow-md ${
              card.accent
            } ${statusFilter === card.key ? 'ring-2 ring-[#064E3B]' : ''}`}
          >
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${card.badge}`}>
              {card.label}
            </span>
            <p className="text-2xl sm:text-3xl font-black mt-2">{card.value}</p>
          </button>
        ))}
      </div>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="font-medium">{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="p-1 hover:bg-rose-100 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#064E3B] text-xs sm:text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="font-medium">{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="p-1 hover:bg-emerald-100 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Status Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                statusFilter === tab
                  ? 'bg-[#064E3B] text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-emerald-50 hover:text-[#064E3B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search username, email, or reason..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
          />
        </div>
      </div>

      {/* Desktop Table & Mobile Cards */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-zinc-500">
            Loading password reset requests...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <KeyRound className="w-10 h-10 text-emerald-300 mx-auto" />
            <p className="text-sm font-bold text-[#064E3B]">No password reset requests found</p>
            <p className="text-xs text-zinc-500">
              Submitted requests waiting for admin approval will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7F8ED] border-b border-emerald-100 text-[11px] font-bold uppercase tracking-wider text-[#064E3B]">
                    <th className="py-3.5 px-5">User</th>
                    <th className="py-3.5 px-5">Email</th>
                    <th className="py-3.5 px-5">Reason</th>
                    <th className="py-3.5 px-5">Requested Date</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-emerald-50/30 transition-colors">
                      <td className="py-4 px-5 font-bold text-[#064E3B]">
                        {item.username}
                      </td>
                      <td className="py-4 px-5 text-zinc-600">{item.email}</td>
                      <td className="py-4 px-5 text-zinc-700 max-w-xs">
                        <p className="line-clamp-2 text-xs sm:text-sm">{item.reason}</p>
                        {item.reviewNote && (
                          <p className="text-[11px] text-zinc-400 mt-1">
                            Note: {item.reviewNote}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-5 text-xs text-zinc-500 whitespace-nowrap">
                        {new Date(item.requestedAt).toLocaleString()}
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        {item.status === 'PENDING' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={processingId === item.id}
                              onClick={() => {
                                setReviewNote('');
                                setConfirmAction({ type: 'APPROVE', item });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064E3B] hover:bg-[#08634B] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              APPROVE
                            </button>
                            <button
                              type="button"
                              disabled={processingId === item.id}
                              onClick={() => {
                                setReviewNote('');
                                setConfirmAction({ type: 'REJECT', item });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              REJECT
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-2">
                            <span className="text-xs text-zinc-400 font-medium">
                              {item.reviewedAt
                                ? `Reviewed ${new Date(item.reviewedAt).toLocaleDateString()}`
                                : 'Processed'}
                            </span>
                            {item.status === 'APPROVED' && (
                              <button
                                type="button"
                                disabled={processingId === item.id}
                                onClick={() => {
                                  setError(null);
                                  setConfirmAction({ type: 'DELETE', item });
                                }}
                                title="Delete Approved Request"
                                aria-label={`Delete password reset request for ${item.username}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-zinc-100">
              {filteredItems.map((item) => (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-[#064E3B]">{item.username}</p>
                      <p className="text-xs text-zinc-500 break-all">{item.email}</p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  <p className="text-xs text-zinc-700 bg-[#FAF7EE] p-3 rounded-xl border border-zinc-100">
                    {item.reason}
                  </p>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span>{new Date(item.requestedAt).toLocaleString()}</span>
                  </div>

                  {item.status === 'PENDING' ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() => {
                          setReviewNote('');
                          setConfirmAction({ type: 'APPROVE', item });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#064E3B] text-white text-xs font-bold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        APPROVE
                      </button>
                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() => {
                          setReviewNote('');
                          setConfirmAction({ type: 'REJECT', item });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
                      >
                        <X className="w-3.5 h-3.5" />
                        REJECT
                      </button>
                    </div>
                  ) : item.status === 'APPROVED' ? (
                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() => {
                          setError(null);
                          setConfirmAction({ type: 'DELETE', item });
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Approved Request</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !processingId && setConfirmAction(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-emerald-100 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black font-serif text-[#064E3B]">
                {confirmAction.type === 'APPROVE'
                  ? 'Approve Password Reset?'
                  : confirmAction.type === 'REJECT'
                    ? 'Reject Password Reset?'
                    : 'Delete Approved Password Reset Request?'}
              </h3>
              <button
                type="button"
                disabled={Boolean(processingId)}
                onClick={() => setConfirmAction(null)}
                className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-500"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF7EE] border border-zinc-200 text-xs space-y-1">
              <p>
                <span className="font-bold text-[#064E3B]">Username:</span>{' '}
                {confirmAction.item.username}
              </p>
              <p>
                <span className="font-bold text-[#064E3B]">Email:</span>{' '}
                {confirmAction.item.email}
              </p>
              <p>
                <span className="font-bold text-[#064E3B]">Reason:</span>{' '}
                {confirmAction.item.reason}
              </p>
            </div>

            <p className="text-xs text-zinc-600 leading-relaxed">
              {confirmAction.type === 'APPROVE'
                ? 'Approving will securely apply the user’s requested pending password, revoke active sessions, and notify the user that they can log in with their new password.'
                : confirmAction.type === 'REJECT'
                  ? 'Rejecting will mark this request as REJECTED, leave the user’s existing password unchanged, and notify the user.'
                  : 'Deleting this approved request removes only the request record from the moderation list. The user account and password will NOT be modified or deleted.'}
            </p>

            {confirmAction.type !== 'DELETE' && (
              <div>
                <label
                  htmlFor="admin-reset-note"
                  className="block text-xs font-bold text-zinc-700 mb-1"
                >
                  Optional Review Note
                </label>
                <textarea
                  id="admin-reset-note"
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Add an internal/user note (optional)..."
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={Boolean(processingId)}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(processingId)}
                onClick={handleConfirmAction}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-sm disabled:opacity-50 ${
                  confirmAction.type === 'APPROVE'
                    ? 'bg-[#064E3B] hover:bg-[#08634B]'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {confirmAction.type === 'APPROVE' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{processingId ? 'Approving...' : 'Confirm Approve'}</span>
                  </>
                ) : confirmAction.type === 'REJECT' ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>{processingId ? 'Rejecting...' : 'Confirm Reject'}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{processingId ? 'Deleting...' : 'Confirm Delete'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPasswordResetRequestsPage;
