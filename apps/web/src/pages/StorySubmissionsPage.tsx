import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Headphones,
  BookOpen,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileArchive,
  ArrowLeft,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  formatBytes,
  uploadStorySubmissionZip,
  validateZipArchiveFile,
} from '../services/storySubmissionStorage';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const StorySubmissionsPage: React.FC = () => {
  const { user, api } = useAuth();

  const [userName, setUserName] = useState(user?.displayName || user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bookTitle, setBookTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [narratorName, setNarratorName] = useState('');
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [agreed, setAgreed] = useState(false);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ id: string; message: string } | null>(null);

  useEffect(() => {
    if (user) {
      setUserName((prev) => prev || user.displayName || user.username || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError(null);
    setSuccess(null);

    if (!file) {
      setZipFile(null);
      return;
    }

    try {
      await validateZipArchiveFile(file);
      setZipFile(file);
    } catch (err: any) {
      setZipFile(null);
      e.target.value = '';
      setError(err?.message || 'Please select a valid .zip archive.');
    }
  };

  const validateForm = (): string | null => {
    if (!userName.trim() || userName.trim().length < 2) {
      return 'Please enter your User Name (at least 2 characters).';
    }
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      return 'Please enter a valid Mail-ID.';
    }
    if (!bookTitle.trim() || bookTitle.trim().length < 2) {
      return 'Please enter the Book Title.';
    }
    if (!authorName.trim() || authorName.trim().length < 2) {
      return 'Please enter the Author Name.';
    }
    if (!zipFile) {
      return 'Please choose a *.ZIP file containing your audio files and cover image.';
    }
    if (!agreed) {
      return 'Please accept the 30-day review and editorial discretion agreement before uploading.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSuccess(null);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      const uploaded = await uploadStorySubmissionZip(zipFile!, (pct) => {
        setUploadProgress(pct);
      });

      const res = await api.submissions.submit({
        userName: userName.trim(),
        email: email.trim().toLowerCase(),
        bookTitle: bookTitle.trim(),
        authorName: authorName.trim(),
        narratorName: narratorName.trim() || undefined,
        storagePath: uploaded.storagePath,
        fileName: uploaded.fileName,
        fileSizeBytes: uploaded.fileSizeBytes,
        contentType: uploaded.contentType,
        agreedToTerms: true,
      });

      setSuccess({
        id: res.submission.id,
        message:
          res.message ||
          'Your audiobook ZIP package has been uploaded and submitted for review.',
      });
      setBookTitle('');
      setAuthorName('');
      setNarratorName('');
      setZipFile(null);
      setAgreed(false);
      setUploadProgress(0);
    } catch (err: any) {
      const apiMsg = err?.response?.data?.message;
      setError(
        Array.isArray(apiMsg)
          ? apiMsg.join(' ')
          : apiMsg || err?.message || 'Submission failed. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 bg-[#FAF7EE] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors">
      <div className="max-w-xl mx-auto space-y-5">
        {/* Back link */}
        <div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#064E3B] dark:text-[#A7F3D0] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Contact Us</span>
          </Link>
        </div>

        {/* Main White Form Card */}
        <div className="bg-white dark:bg-[#04281E] rounded-3xl shadow-xl border border-[#B8DCC5] dark:border-[#0F4738] p-6 sm:p-10 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center relative w-14 h-14 rounded-2xl bg-[#E8F0E2] dark:bg-[#083325] border border-[#B8DCC5] dark:border-[#124835] text-[#064E3B] dark:text-[#A7F3D0] mx-auto">
              <Headphones className="w-7 h-7" />
              <BookOpen className="w-3.5 h-3.5 absolute bottom-2 text-[#166534] dark:text-emerald-400" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#064E3B] dark:text-[#FAF7EE]">
              Story Submissions / Donor
            </h1>
            <p className="text-xs sm:text-sm text-[#173D2E]/80 dark:text-stone-300 max-w-md mx-auto leading-relaxed">
              Share your original stories, novels or valuable books with us for audiobook production consideration.
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {/* Success Banner */}
          {success && (
            <div
              role="status"
              className="p-4 rounded-2xl bg-[#E5F4E9] dark:bg-emerald-950/40 border border-[#B8DCC5] dark:border-emerald-800 space-y-1.5 text-xs sm:text-sm text-[#064E3B] dark:text-emerald-300"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-[#047857]" />
                <div>
                  <p className="font-bold">{success.message}</p>
                  <p className="text-[11px] opacity-80 mt-1">
                    Reference ID: <span className="font-mono">{success.id}</span> · Status: PENDING_REVIEW
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* 1. User Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="sub-username"
                className="block text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                User Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-username"
                type="text"
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
              />
            </div>

            {/* 2. Mail-ID */}
            <div className="space-y-1.5">
              <label
                htmlFor="sub-email"
                className="block text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Mail-ID <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email ID"
                className="w-full px-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
              />
            </div>

            {/* 3. Book Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="sub-book-title"
                className="block text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Book Title <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-book-title"
                type="text"
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Enter the book title"
                className="w-full px-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
              />
            </div>

            {/* 4. Author Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="sub-author"
                className="block text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Author Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-author"
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Enter the author name"
                className="w-full px-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
              />
            </div>

            {/* 5. Narrator Name (Optional) */}
            <div className="space-y-1.5">
              <label
                htmlFor="sub-narrator"
                className="block text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Narrator Name (Optional)
              </label>
              <input
                id="sub-narrator"
                type="text"
                value={narratorName}
                onChange={(e) => setNarratorName(e.target.value)}
                placeholder="Enter narrator name (optional)"
                className="w-full px-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
              />
            </div>

            {/* 6. Upload Audio Files And Cover Image (*.ZIP) */}
            <div className="space-y-2">
              <label
                htmlFor="sub-zip"
                className="block text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Upload Audio Files And Cover Image (*.ZIP) <span className="text-rose-600">*</span>
              </label>

              <label
                htmlFor="sub-zip"
                className="flex items-center justify-center gap-2.5 w-full px-4 py-3.5 rounded-xl bg-[#E8F0E2] dark:bg-[#083325] border border-dashed border-[#064E3B]/40 dark:border-[#124835] hover:border-[#064E3B] text-[#064E3B] dark:text-[#A7F3D0] text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Choose ZIP file (Audio files + Cover image)</span>
                <input
                  id="sub-zip"
                  type="file"
                  accept=".zip,application/zip,application/x-zip-compressed"
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                  className="hidden"
                />
              </label>

              {zipFile && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF7EE] dark:bg-[#073224] border border-[#B8DCC5] dark:border-[#124835] text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileArchive className="w-4 h-4 text-[#064E3B] dark:text-[#00C878] shrink-0" />
                    <span className="font-bold truncate">{zipFile.name}</span>
                    <span className="text-stone-500 dark:text-stone-400 shrink-0">
                      ({formatBytes(zipFile.size)})
                    </span>
                  </div>
                  {!isSubmitting && (
                    <button
                      type="button"
                      onClick={() => setZipFile(null)}
                      aria-label="Remove selected ZIP file"
                      className="text-stone-400 hover:text-rose-600 p-0.5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              {isSubmitting && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-[#064E3B] dark:text-[#A7F3D0]">
                    <span>Uploading ZIP archive...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E8F0E2] dark:bg-[#083325] overflow-hidden">
                    <div
                      className="h-full bg-[#064E3B] dark:bg-[#00C878] transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Exact Important Note & Mandatory Agreement Checkbox */}
            <label
              htmlFor="sub-agree"
              className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FAF7EE] dark:bg-[#083325] border border-[#B8DCC5] dark:border-[#124835] cursor-pointer select-none text-xs sm:text-sm text-[#123D32] dark:text-stone-200"
            >
              <input
                id="sub-agree"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                disabled={isSubmitting}
                className="mt-1 w-4 h-4 rounded border-[#B8DCC5] text-[#064E3B] focus:ring-[#00C878] accent-[#064E3B] cursor-pointer shrink-0"
              />
              <span className="leading-relaxed">
                It may take up to 30 days to upload the book. Whether or not to upload this book is our choice. This book will be uploaded after it has been analyzed.
              </span>
            </label>

            {/* Dark Green Rounded Upload Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto min-w-[210px] py-3.5 px-8 rounded-full font-bold text-sm sm:text-base bg-[#064E3B] hover:bg-[#043b2c] text-white shadow-lg shadow-emerald-950/20 hover:scale-[1.01] active:scale-[0.98] transition-all disabled:opacity-60 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Uploading ({uploadProgress}%)...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Upload</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default StorySubmissionsPage;
