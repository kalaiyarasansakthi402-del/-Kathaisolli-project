import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileArchive,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  RefreshCw,
  AlertCircle,
  Eye,
  X,
  SearchCheck,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

type SubmissionStatus = 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

interface StatusHistoryEntry {
  status: SubmissionStatus;
  reviewedAt: string;
  reviewedById: string | null;
  reviewNote: string | null;
}

interface StorySubmissionItem {
  id: string;
  userId: string | null;
  userName: string;
  email: string;
  bookTitle: string;
  authorName: string;
  narratorName: string | null;
  storagePath: string;
  fileName: string;
  fileSizeBytes: number;
  status: SubmissionStatus;
  submittedAt: string;
  reviewedAt: string | null;
  reviewedById?: string | null;
  reviewNote: string | null;
  statusHistory?: StatusHistoryEntry[];
}

interface SubmissionStats {
  total: number;
  pendingReview: number;
  underReview: number;
  approved: number;
  rejected: number;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function StatusBadge({ status }: { status: SubmissionStatus }) {
  if (status === 'APPROVED') {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-emerald-100 text-emerald-800">
        <CheckCircle2 className="w-3 h-3" />
        APPROVED
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-rose-100 text-rose-800">
        <XCircle className="w-3 h-3" />
        REJECTED
      </span>
    );
  }
  if (status === 'UNDER_REVIEW') {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-sky-100 text-sky-800">
        <SearchCheck className="w-3 h-3" />
        UNDER_REVIEW
      </span>
    );
  }
  return (
    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-amber-100 text-amber-800">
      <Clock className="w-3 h-3" />
      PENDING_REVIEW
    </span>
  );
}

export const AdminSubmissionsPage: React.FC = () => {
  const { api } = useAdminAuth();

  const [statusFilter, setStatusFilter] = useState<'ALL' | SubmissionStatus>('ALL');
  const [items, setItems] = useState<StorySubmissionItem[]>([]);
  const [stats, setStats] = useState<SubmissionStats>({
    total: 0,
    pendingReview: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<StorySubmissionItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StorySubmissionItem | null>(null);
  const [modalNote, setModalNote] = useState('');

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.admin.listStorySubmissions(statusFilter);
      const loaded = res.items || [];
      setItems(loaded);
      if (res.stats) {
        setStats(res.stats);
      }
      if (selectedItem) {
        const refreshed = loaded.find((i: StorySubmissionItem) => i.id === selectedItem.id);
        if (refreshed) setSelectedItem(refreshed);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load story submissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, [statusFilter]);

  const handleSecureDownload = async (id: string) => {
    try {
      setActionId(id);
      setError(null);
      const res = await api.admin.getStorySubmissionDownloadUrl(id);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to generate secure download link for this ZIP archive.',
      );
    } finally {
      setActionId(null);
    }
  };

  const handleReview = async (
    id: string,
    status: SubmissionStatus,
    noteText?: string,
  ) => {
    const trimmed = (noteText ?? '').trim();
    if (status === 'REJECTED' && !trimmed) {
      setError('Please enter a rejection reason in the review notes before rejecting.');
      return;
    }

    try {
      setActionId(id);
      setError(null);
      setNotice(null);
      await api.admin.reviewStorySubmission(id, {
        status,
        reviewNote: trimmed || undefined,
      });
      setNotice(`Submission marked as ${status.replace('_', ' ')}.`);
      await loadSubmissions();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to update review status.');
    } finally {
      setActionId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setActionId(deleteTarget.id);
      setError(null);
      setNotice(null);
      const res = await api.admin.deleteStorySubmission(deleteTarget.id);
      setNotice(res.message || `Deleted approved submission "${deleteTarget.bookTitle}".`);
      if (selectedItem?.id === deleteTarget.id) {
        setSelectedItem(null);
      }
      setDeleteTarget(null);
      await loadSubmissions();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to delete approved story submission.',
      );
    } finally {
      setActionId(null);
    }
  };

  const openDetails = (item: StorySubmissionItem) => {
    setSelectedItem(item);
    setModalNote(item.reviewNote || '');
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-serif text-[#064E3B]">
            Story Submissions / Donor (கதை சமர்ப்பிப்புகள்)
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Review submitted audiobook ZIP packages, inspect metadata, and approve or reject submissions.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSubmissions}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Real Database Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1">
          <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Total Submissions</p>
          <p className="text-2xl font-black text-[#064E3B]">{stats.total}</p>
        </div>
        <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 space-y-1">
          <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">Pending Review</p>
          <p className="text-2xl font-black text-amber-900">
            {stats.pendingReview}
            {stats.underReview > 0 && (
              <span className="text-xs font-semibold text-sky-700 ml-2">
                (+{stats.underReview} Under Review)
              </span>
            )}
          </p>
        </div>
        <div className="rounded-2xl bg-green-50 border border-green-200 p-4 space-y-1">
          <p className="text-xs font-bold text-green-800 uppercase tracking-wider">Approved</p>
          <p className="text-2xl font-black text-green-900">{stats.approved}</p>
        </div>
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-1">
          <p className="text-xs font-bold text-rose-800 uppercase tracking-wider">Rejected</p>
          <p className="text-2xl font-black text-rose-900">{stats.rejected}</p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              statusFilter === tab
                ? 'bg-[#064E3B] text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {tab === 'ALL' ? 'All' : tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="p-1 rounded hover:bg-rose-100 text-rose-600"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#064E3B] text-xs sm:text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-1 rounded hover:bg-emerald-100 text-emerald-700"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Submissions Table */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            Loading story submissions...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileArchive className="w-8 h-8 text-emerald-700/50 mx-auto" />
            <p className="text-sm font-bold text-gray-800">No story submissions found</p>
            <p className="text-xs text-gray-500">
              Submitted audiobook ZIP packages will appear here for editorial review.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-4">Submission ID</th>
                  <th className="py-3.5 px-4">User Name</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Book Title</th>
                  <th className="py-3.5 px-4">Author Name</th>
                  <th className="py-3.5 px-4">Narrator Name</th>
                  <th className="py-3.5 px-4">Submission Date</th>
                  <th className="py-3.5 px-4">Review Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {items.map((item) => {
                  const busy = actionId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-[11px] text-gray-500">
                        {item.id.slice(0, 8)}…
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-900">{item.userName}</td>
                      <td className="py-3.5 px-4 text-gray-600">{item.email}</td>
                      <td className="py-3.5 px-4 font-bold text-[#064E3B]">{item.bookTitle}</td>
                      <td className="py-3.5 px-4">{item.authorName}</td>
                      <td className="py-3.5 px-4 text-gray-500">{item.narratorName || '—'}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-gray-500">
                        {new Date(item.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetails(item)}
                            title="View Details & Review"
                            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSecureDownload(item.id)}
                            title="Securely Download ZIP"
                            className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] disabled:opacity-50"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReview(item.id, 'APPROVED', item.reviewNote || 'Approved')}
                            title="Approve Submission"
                            className="p-1.5 rounded-lg bg-[#064E3B] hover:bg-[#043b2c] text-white disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => openDetails(item)}
                            title="Reject with Reason"
                            className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                          {item.status === 'APPROVED' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setError(null);
                                setDeleteTarget(item);
                              }}
                              title="Delete Approved Submission"
                              aria-label={`Delete ${item.bookTitle}`}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submission Details & Moderation Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-8 space-y-5 border border-gray-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="absolute right-5 top-5 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1 pr-8">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black font-serif text-[#064E3B]">
                  {selectedItem.bookTitle}
                </h2>
                <StatusBadge status={selectedItem.status} />
              </div>
              <p className="text-xs font-mono text-gray-500">ID: {selectedItem.id}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 rounded-2xl p-4 border border-gray-200">
              <div>
                <span className="text-gray-500 block">Author Name</span>
                <span className="font-bold text-gray-900">{selectedItem.authorName}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Narrator Name</span>
                <span className="font-bold text-gray-900">{selectedItem.narratorName || 'Not specified'}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Submitter User Name</span>
                <span className="font-bold text-gray-900">{selectedItem.userName}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Submitter Email</span>
                <span className="font-bold text-gray-900">{selectedItem.email}</span>
              </div>
              <div>
                <span className="text-gray-500 block">ZIP Archive</span>
                <span className="font-bold text-gray-900">
                  {selectedItem.fileName} ({formatBytes(selectedItem.fileSizeBytes)})
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Submitted At</span>
                <span className="font-bold text-gray-900">
                  {new Date(selectedItem.submittedAt).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={actionId === selectedItem.id}
                onClick={() => handleSecureDownload(selectedItem.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-[#064E3B] text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                <span>Securely Download ZIP</span>
              </button>

              {selectedItem.status === 'APPROVED' && (
                <Link
                  to="/admin/stories/new"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#043b2c] text-white text-xs font-bold"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Proceed to Create Audiobook</span>
                </Link>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700">
                Internal Review Notes / Rejection Reason
              </label>
              <textarea
                rows={3}
                value={modalNote}
                onChange={(e) => setModalNote(e.target.value)}
                placeholder="Add editorial review notes (required when rejecting)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={actionId === selectedItem.id}
                onClick={() => handleReview(selectedItem.id, 'UNDER_REVIEW', modalNote)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold disabled:opacity-50"
              >
                <SearchCheck className="w-3.5 h-3.5" />
                <span>Mark Under Review</span>
              </button>
              <button
                type="button"
                disabled={actionId === selectedItem.id}
                onClick={() => handleReview(selectedItem.id, 'APPROVED', modalNote)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-[#043b2c] text-white text-xs font-bold disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                disabled={actionId === selectedItem.id}
                onClick={() => handleReview(selectedItem.id, 'REJECTED', modalNote)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
              {selectedItem.status === 'APPROVED' && (
                <button
                  type="button"
                  disabled={actionId === selectedItem.id}
                  onClick={() => setDeleteTarget(selectedItem)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold disabled:opacity-50 ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>

            {selectedItem.statusHistory && selectedItem.statusHistory.length > 0 && (
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Audit History
                </h3>
                <div className="space-y-1.5">
                  {selectedItem.statusHistory.map((h, idx) => (
                    <div
                      key={idx}
                      className="text-[11px] bg-gray-50 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="font-bold text-gray-800">{h.status}</span>
                      {h.reviewNote && <span className="text-gray-600">“{h.reviewNote}”</span>}
                      <span className="text-gray-400">
                        {new Date(h.reviewedAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Delete Approved Submission Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => actionId !== deleteTarget.id && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 border border-rose-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black font-serif text-rose-800">
                Delete Approved Submission?
              </h3>
              <button
                type="button"
                disabled={actionId === deleteTarget.id}
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"
                aria-label="Close delete confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 text-xs space-y-1">
              <p>
                <span className="font-bold text-gray-800">Book Title:</span>{' '}
                <span className="font-semibold text-[#064E3B]">{deleteTarget.bookTitle}</span>
              </p>
              <p>
                <span className="font-bold text-gray-800">Submitted By:</span>{' '}
                {deleteTarget.userName} ({deleteTarget.email})
              </p>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              This will remove the approved submission record from the moderation list and update dashboard counts while preserving audit history. Published audiobooks in the catalog will not be affected.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={actionId === deleteTarget.id}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionId === deleteTarget.id}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{actionId === deleteTarget.id ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSubmissionsPage;
