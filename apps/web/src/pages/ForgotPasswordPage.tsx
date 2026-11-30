import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  FileText,
  Info,
  Send,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordPage: React.FC = () => {
  const { forgotPassword } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [reason, setReason] = useState('');
  const [agreed, setAgreed] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const validateForm = (): string | null => {
    const trimmedUser = username.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedReason = reason.trim();

    if (!trimmedUser) {
      return 'Please enter your User Name.';
    }
    if (trimmedUser.length < 2) {
      return 'User Name must be at least 2 characters.';
    }
    if (!trimmedEmail) {
      return 'Please enter your Mail-ID.';
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return 'Please enter a valid Mail-ID (e.g. name@example.com).';
    }
    if (!password) {
      return 'Please enter your new Password.';
    }
    if (password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (!confirmPassword) {
      return 'Please re-enter your new Password.';
    }
    if (password !== confirmPassword) {
      return 'Password and Re-Password do not match.';
    }
    if (!trimmedReason) {
      return 'Please enter the Reason for password reset.';
    }
    if (trimmedReason.length < 5) {
      return 'Reason must be at least 5 characters.';
    }
    if (!agreed) {
      return 'Please accept the 20 working days processing period agreement before submitting.';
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
    try {
      const res = await forgotPassword({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        newPassword: password,
        reason: reason.trim(),
        agreedToTerms: true,
      });

      setSuccess(
        res?.message ||
          'Your password reset request has been submitted for review. If your account details match our records, it will be processed within 20 working days.',
      );
      setPassword('');
      setConfirmPassword('');
      setReason('');
      setAgreed(false);
    } catch (err: any) {
      const apiMsg = err?.response?.data?.message;
      setError(
        Array.isArray(apiMsg)
          ? apiMsg.join(' ')
          : apiMsg || 'Unable to process your request right now. Please try again shortly.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] relative overflow-hidden bg-[#F7F8ED] dark:bg-[#03261C] text-[#123D32] dark:text-[#F8F5E9] py-8 sm:py-12 px-4 sm:px-6 transition-colors">
      {/* Subtle Botanical Background Accents */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#00C878]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#064E3B]/15 blur-3xl" />

      <div className="relative z-10 max-w-2xl mx-auto space-y-6">
        {/* Top Kathaisolli Branding Header */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#E7F5EC] border border-[#B8DCC5] text-[#064E3B] shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-tamil text-[#064E3B] dark:text-[#A7F3D0] tracking-tight">
            கதைசொல்லி
          </h1>
          <p className="text-base sm:text-lg font-bold font-serif text-[#123D32] dark:text-white leading-none">
            Kathaisolli
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#123D32]/80 dark:text-[#A7F3D0]/90">
            Tamil Audiobooks for Every Reader
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white dark:bg-[#04281E] rounded-3xl shadow-xl border border-[#B8DCC5] dark:border-[#0F4738] p-6 sm:p-10 space-y-6">
          {/* Card Title & Lock Badge */}
          <div className="text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E5F4E9] dark:bg-[#083325] border border-[#B8DCC5] dark:border-[#124835] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6 text-[#064E3B] dark:text-[#00C878]" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#123D32] dark:text-[#FAF7EE]">
              Forgot Password
            </h2>
            <p className="text-xs sm:text-sm text-[#123D32]/80 dark:text-stone-300">
              Reset your password to regain access to your account.
            </p>
            <div className="w-12 h-1 rounded-full bg-[#00C878] mx-auto pt-0.5" />
          </div>

          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-rose-600" />
              <span className="flex-1 font-medium">{error}</span>
            </div>
          )}

          {/* Success Alert */}
          {success && (
            <div
              role="status"
              className="p-4 rounded-2xl bg-[#E5F4E9] dark:bg-emerald-950/40 border border-[#B8DCC5] dark:border-emerald-800 flex items-start gap-3 text-xs sm:text-sm text-[#064E3B] dark:text-emerald-300"
            >
              <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0 text-[#00C878]" />
              <span className="flex-1 font-medium">{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* 1. User Name */}
            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
              <label
                htmlFor="fp-username"
                className="sm:col-span-4 text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                User Name <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <User className="w-4 h-4 text-[#064E3B]/70 dark:text-[#A7F3D0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="fp-username"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Enter your user name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
                />
              </div>
            </div>

            {/* 2. Mail-ID */}
            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
              <label
                htmlFor="fp-email"
                className="sm:col-span-4 text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Mail-ID <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <Mail className="w-4 h-4 text-[#064E3B]/70 dark:text-[#A7F3D0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="fp-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Enter your registered email ID"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
                />
              </div>
            </div>

            {/* 3. Password */}
            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
              <label
                htmlFor="fp-password"
                className="sm:col-span-4 text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Password <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <Lock className="w-4 h-4 text-[#064E3B]/70 dark:text-[#A7F3D0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="fp-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#123D32]/65 hover:text-[#064E3B] dark:text-stone-400 dark:hover:text-[#A7F3D0] p-1"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 4. Re-Password */}
            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
              <label
                htmlFor="fp-confirm-password"
                className="sm:col-span-4 text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Re-Password <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <Lock className="w-4 h-4 text-[#064E3B]/70 dark:text-[#A7F3D0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="fp-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide re-password' : 'Show re-password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#123D32]/65 hover:text-[#064E3B] dark:text-stone-400 dark:hover:text-[#A7F3D0] p-1"
                >
                  {showConfirmPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 5. Reason */}
            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-start gap-1.5 sm:gap-4">
              <label
                htmlFor="fp-reason"
                className="sm:col-span-4 sm:pt-2.5 text-xs sm:text-sm font-bold text-[#123D32] dark:text-stone-200"
              >
                Reason <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <FileText className="w-4 h-4 text-[#064E3B]/70 dark:text-[#A7F3D0] absolute left-3.5 top-3 pointer-events-none" />
                <textarea
                  id="fp-reason"
                  name="reason"
                  rows={3}
                  required
                  placeholder="Enter the reason for password reset"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#B8DCC5] dark:border-[#104434] bg-white dark:bg-[#073224] text-[#123D32] dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00C878] focus:border-[#064E3B] transition-all resize-y"
                />
              </div>
            </div>

            {/* Important Note */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-[#E5F4E9] dark:bg-[#083325] border border-[#B8DCC5] dark:border-[#124835] flex items-start gap-3 text-xs sm:text-sm text-[#123D32] dark:text-[#E8F0E2]">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-[#00C878]" />
              <p className="leading-relaxed">
                <strong className="font-bold">Important Note:</strong> The maximum processing period is 20 working days, excluding weekends and officially declared public holidays.
              </p>
            </div>

            {/* Mandatory Agreement Checkbox */}
            <label
              htmlFor="fp-agree"
              className="flex items-start gap-3 cursor-pointer select-none text-xs sm:text-sm text-[#123D32] dark:text-stone-200 px-1"
            >
              <input
                id="fp-agree"
                name="agreedToTerms"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#B8DCC5] text-[#064E3B] focus:ring-[#00C878] accent-[#064E3B] cursor-pointer flex-shrink-0"
              />
              <span className="leading-relaxed">
                I agree that the maximum processing period is 20 working days, excluding weekends and officially declared public holidays.
              </span>
            </label>

            {/* Submit Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto min-w-[200px] py-3 px-8 rounded-full font-bold text-sm sm:text-base bg-[#064E3B] hover:bg-[#043b2c] text-white shadow-lg shadow-emerald-950/20 hover:scale-[1.01] active:scale-[0.98] transition-all disabled:opacity-60 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Back to Login */}
          <div className="text-center pt-4 border-t border-[#B8DCC5]/60 dark:border-[#104434]">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#064E3B] dark:text-[#A7F3D0] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
