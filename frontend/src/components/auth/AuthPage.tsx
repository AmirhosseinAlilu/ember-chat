import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
  Zap,
} from 'lucide-react';
import type { AuthMode, AuthUser } from '../../types/auth';
import {
  AVATAR_COLOR_PRESETS,
  createSimulatedLaravel422Response,
  mapLaravel422Errors,
  validateEmail,
  validateLoginForm,
  validateName,
  validatePassword,
  validatePasswordConfirmation,
  validateRegisterForm,
} from '../../utils/validation';
import { CURRENT_USER, MOCK_USERS } from '../../data/mockChatData';
import { escapeXml } from '../../utils/chatUtils';
import {
  apiJsonRequest,
  ensureSanctumCsrfCookie,
  type ApiErrorPayload,
} from '../../lib/api';
import { FormInput } from './FormInput';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { AuthShowcasePanel } from './AuthShowcasePanel';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

function createCustomAvatarSvg(initials: string, bgStart: string, bgEnd: string): string {
  const safeInitials = escapeXml(initials);
  const safeStart = /^#[0-9A-Fa-f]{6}$/.test(bgStart) ? bgStart : '#6366F1';
  const safeEnd = /^#[0-9A-Fa-f]{6}$/.test(bgEnd) ? bgEnd : '#8B5CF6';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${safeStart}" />
        <stop offset="100%" stop-color="${safeEnd}" />
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(#g)" />
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#F8FAFC" font-family="Inter, sans-serif" font-weight="700" font-size="40">${safeInitials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const isDemoModeEnabled =
  typeof import.meta !== 'undefined' &&
  (import.meta.env?.DEV === true ||
    import.meta.env?.VITE_ENABLE_DEMO_MODE === 'true');

export const AuthPage: React.FC<AuthPageProps> = ({
  onAuthenticated,
  isDark,
  onToggleTheme,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    AVATAR_COLOR_PRESETS[0].id
  );

  // Validation & Server 422 States
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverBannerError, setServerBannerError] = useState<string | null>(null);
  const [simulate422Mode, setSimulate422Mode] = useState<boolean>(false);
  const [shakeKey, setShakeKey] = useState<number>(0);

  // Submission & Demo Auto-Typing States
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [authStepLabel, setAuthStepLabel] = useState<string>('Authenticating...');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Forgot Password Modal State
  const [isForgotModalOpen, setIsForgotModalOpen] = useState<boolean>(false);
  const [forgotEmail, setForgotEmail] = useState<string>('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState<boolean>(false);

  // Password Reset Completion Modal State (`/reset-password?token=...&email=...`)
  const [resetParams, setResetParams] = useState<{
    token: string;
    email: string;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    if (window.location.pathname === '/reset-password') {
      const sp = new URLSearchParams(window.location.search);
      const token = sp.get('token') || '';
      const resetEmail = sp.get('email') || '';
      if (token) {
        return { token, email: resetEmail };
      }
    }
    return null;
  });
  const [resetPassword, setResetPassword] = useState<string>('');
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState<string>('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [isCompletingReset, setIsCompletingReset] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const handleSwitchMode = (nextMode: AuthMode) => {
    if (isSubmitting) return;
    setMode(nextMode);
    setFieldErrors({});
    setServerBannerError(null);
    setSuccessBanner(null);
  };

  // Real-time / On-Blur Field Validators
  const handleBlurName = () => {
    if (mode !== 'register') return;
    const err = validateName(name);
    setFieldErrors((prev) => ({ ...prev, name: err ?? '' }));
  };

  const handleBlurEmail = () => {
    const err = validateEmail(email);
    setFieldErrors((prev) => ({ ...prev, email: err ?? '' }));
  };

  const handleBlurPassword = () => {
    const err = validatePassword(password);
    setFieldErrors((prev) => ({ ...prev, password: err ?? '' }));
  };

  const handleBlurConfirmPassword = () => {
    if (mode !== 'register') return;
    const err = validatePasswordConfirmation(password, passwordConfirmation);
    setFieldErrors((prev) => ({ ...prev, password_confirmation: err ?? '' }));
  };

  const handleTriggerLaravel422Simulation = () => {
    const targetEmail = email.trim() || 'duplicate.user@emberchat.dev';
    if (!email.trim()) {
      setEmail(targetEmail);
    }
    const simulated422 = createSimulatedLaravel422Response(mode, targetEmail);
    const mapped = mapLaravel422Errors(simulated422);
    setServerBannerError(simulated422.message);
    setFieldErrors(mapped);
    setShakeKey((k) => k + 1);
  };

  /**
   * 1-Click Offline UI Preview (Available strictly in development or when VITE_ENABLE_DEMO_MODE="true")
   */
  const handleOneClickDemoLogin = (accountIndex: 1 | 2) => {
    if (isSubmitting || !isDemoModeEnabled) return;
    setMode('login');
    setFieldErrors({});
    setServerBannerError(null);
    setSimulate422Mode(false);

    const demoEmail =
      accountIndex === 1 ? 'amir@emberchat.dev' : 'sarah@emberchat.dev';

    setIsSubmitting(true);
    setAuthStepLabel('Launching local UI preview...');
    setEmail(demoEmail);
    setPassword('');

    const selectedUser =
      accountIndex === 1 ? CURRENT_USER : MOCK_USERS['u-sarah'];

    setSuccessBanner(
      `Local UI preview active for ${selectedUser.name}. Real backend endpoints remain protected.`
    );

    const stepTimer = window.setTimeout(() => {
      onAuthenticated({
        id: selectedUser.id,
        name: selectedUser.name,
        email: demoEmail,
        roleTitle: selectedUser.roleTitle,
        avatarUrl: selectedUser.avatarUrl,
        avatarColor: selectedUser.avatarColor,
        sanctumToken: `demo|preview_${crypto.randomUUID().slice(0, 12)}`,
      });
    }, 350);

    timersRef.current.push(stepTimer);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setServerBannerError(null);
    setSuccessBanner(null);

    const errors =
      mode === 'login'
        ? validateLoginForm({ email, password, remember: rememberMe })
        : validateRegisterForm({
            name,
            email,
            password,
            password_confirmation: passwordConfirmation,
            avatarPresetId: selectedPresetId,
          });

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setShakeKey((k) => k + 1);
      return;
    }

    if (simulate422Mode && isDemoModeEnabled) {
      const err422 = createSimulatedLaravel422Response(mode, email);
      setServerBannerError(err422.message);
      setFieldErrors(mapLaravel422Errors(err422));
      setShakeKey((k) => k + 1);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setAuthStepLabel('Fetching GET /sanctum/csrf-cookie...');

    try {
      await ensureSanctumCsrfCookie().catch(() => {});

      setAuthStepLabel(
        mode === 'login'
          ? 'Sending POST /api/login...'
          : 'Sending POST /api/register...'
      );

      const endpoint = mode === 'login' ? '/api/login' : '/api/register';
      const bodyPayload =
        mode === 'login'
          ? { email: email.trim(), password, remember: rememberMe }
          : {
              name: name.trim(),
              email: email.trim(),
              password,
              password_confirmation: passwordConfirmation,
              avatarPresetId: selectedPresetId,
            };

      const res = await apiJsonRequest<{
        data?: AuthUser;
        message?: string;
        errors?: Record<string, string[]>;
      }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(bodyPayload),
      });

      if (!res.ok || !res.data?.data) {
        if (res.status === 422 && res.data?.errors) {
          setServerBannerError(
            res.data.message || 'Validation failed (422 Unprocessable Entity).'
          );
          setFieldErrors(
            mapLaravel422Errors({
              message: res.data.message || 'Validation failed.',
              errors: res.data.errors,
            })
          );
        } else if (res.status === 429) {
          setServerBannerError(
            'Too many authentication attempts. Please wait a minute and try again.'
          );
        } else {
          setServerBannerError(
            res.data?.message || 'Authentication failed. Please check your credentials.'
          );
        }
        setIsSubmitting(false);
        setShakeKey((k) => k + 1);
        return;
      }

      const apiUser = res.data.data;
      const preset =
        AVATAR_COLOR_PRESETS.find((p) => p.id === selectedPresetId) ??
        AVATAR_COLOR_PRESETS[0];

      const words = (apiUser.name || 'User').split(' ').filter(Boolean);
      const initials = (
        words.length >= 2
          ? `${words[0][0]}${words[1][0]}`
          : (apiUser.name || 'EC').slice(0, 2)
      ).toUpperCase();

      const authUser: AuthUser = {
        id: apiUser.id,
        name: apiUser.name,
        email: apiUser.email,
        roleTitle: apiUser.roleTitle || 'Software Engineer · EmberChat Member',
        avatarUrl:
          apiUser.avatarUrl ||
          createCustomAvatarSvg(initials, preset.bgStartHex, preset.bgEndHex),
        avatarColor: apiUser.avatarColor || preset.ringColorHex,
        sanctumToken: apiUser.sanctumToken || '',
      };

      setSuccessBanner(
        mode === 'register'
          ? `Account created for "${authUser.name}"! Redirecting to workspace...`
          : `Authenticated! Welcome back, ${authUser.name}.`
      );

      const tRedirect = window.setTimeout(() => {
        onAuthenticated(authUser);
      }, 250);
      timersRef.current.push(tRedirect);
    } catch {
      setServerBannerError(
        'Unable to reach the authentication server. Verify the Laravel API is running.'
      );
      setIsSubmitting(false);
      setShakeKey((k) => k + 1);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmail(forgotEmail);
    if (err) {
      setForgotError(err);
      return;
    }
    setForgotError(null);
    setForgotSuccess(null);
    setIsSendingReset(true);

    try {
      await ensureSanctumCsrfCookie().catch(() => {});
      const res = await apiJsonRequest<ApiErrorPayload>(
        '/api/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email: forgotEmail.trim() }),
        }
      );
      setIsSendingReset(false);

      if (!res.ok) {
        setForgotError(
          res.data?.errors?.email?.[0] ||
            res.data?.message ||
            'Unable to process password reset request.'
        );
        return;
      }

      setForgotSuccess(
        res.data?.message ||
          'If an account exists for that email, a password reset link has been sent.'
      );
    } catch {
      setIsSendingReset(false);
      setForgotError('Unable to reach authentication server.');
    }
  };

  const handleCompleteResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetParams || isCompletingReset) return;

    const passErr = validatePassword(resetPassword);
    if (passErr) {
      setResetError(passErr);
      return;
    }
    const confErr = validatePasswordConfirmation(
      resetPassword,
      resetPasswordConfirm
    );
    if (confErr) {
      setResetError(confErr);
      return;
    }

    setResetError(null);
    setIsCompletingReset(true);

    try {
      await ensureSanctumCsrfCookie().catch(() => {});
      const res = await apiJsonRequest<ApiErrorPayload>(
        '/api/reset-password',
        {
          method: 'POST',
          body: JSON.stringify({
            token: resetParams.token,
            email: resetParams.email,
            password: resetPassword,
            password_confirmation: resetPasswordConfirm,
          }),
        }
      );
      setIsCompletingReset(false);

      if (!res.ok) {
        setResetError(
          res.data?.errors?.email?.[0] ||
            res.data?.errors?.password?.[0] ||
            res.data?.message ||
            'Password reset failed or token expired.'
        );
        return;
      }

      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', '/');
      }
      setEmail(resetParams.email);
      setResetParams(null);
      setResetPassword('');
      setResetPasswordConfirm('');
      setMode('login');
      setSuccessBanner(
        res.data?.message ||
          'Password reset successfully. You may now sign in with your new password.'
      );
    } catch {
      setIsCompletingReset(false);
      setResetError('Unable to reach authentication server.');
    }
  };

  return (
    <div
      dir="ltr"
      className="min-h-screen w-screen overflow-x-hidden bg-app-canvas text-text-primary flex flex-col lg:flex-row font-sans"
    >
      {/* Column 1: Interactive Auth Form Container (Left Side on Desktop in LTR, Full Width on Mobile) */}
      <main
        aria-label="Authentication form"
        className="flex-1 flex flex-col justify-between px-4 sm:px-8 xl:px-14 py-6 overflow-y-auto"
      >
        {/* Top Brand Bar + Theme Toggle */}
        <header className="flex items-center justify-between gap-4 max-w-lg w-full mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-indigo border border-brand-violet/50 flex items-center justify-center text-white shadow-indigo-glow">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-text-primary tracking-tight">
                EmberChat Realtime
              </h1>
              <p className="text-[11px] text-muted-gray">
                Unified Laravel Sanctum &amp; Reverb Authentication Gateway
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light Mode' : 'Dark Mode (#090A0F)'}
            className="p-2.5 rounded-xl bg-app-surface border border-app-border text-muted-gray hover:text-accent-emerald transition-colors cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-accent-emerald" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </header>

        {/* Center Auth Form Card */}
        <div className="my-6 max-w-lg w-full mx-auto rounded-2xl bg-app-surface/95 backdrop-blur-md border border-app-border p-5 sm:p-7 shadow-cyber-glass space-y-5">
          {/* Segmented Mode Switcher: Sign In | Create Account */}
          <div
            role="tablist"
            aria-label="Choose Sign In or Create Account"
            className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-app-canvas border border-app-border"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => handleSwitchMode('login')}
              className={`relative py-2 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-emerald ${
                mode === 'login'
                  ? 'bg-brand-indigo text-white shadow-indigo-glow'
                  : 'text-muted-gray hover:text-text-primary'
              }`}
            >
              <span>Sign In</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => handleSwitchMode('register')}
              className={`relative py-2 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-emerald ${
                mode === 'register'
                  ? 'bg-brand-indigo text-white shadow-indigo-glow'
                  : 'text-muted-gray hover:text-text-primary'
              }`}
            >
              <span>Create Account</span>
            </button>
          </div>

          {/* 1-Click Demo Access Banner (Dev / Explicit Demo Mode Only) */}
          {isDemoModeEnabled && (
            <div className="p-3.5 rounded-xl bg-brand-indigo/10 border border-brand-indigo/35 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-indigo dark:text-accent-emerald">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>UI Preview Mode (Offline Sandbox)</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleOneClickDemoLogin(1)}
                  className="py-2.5 px-3 rounded-xl bg-brand-indigo hover:bg-brand-violet text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <KeyRound className="w-3.5 h-3.5 text-accent-emerald shrink-0" />
                  <span className="truncate">Preview Account 1 (Amir)</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleOneClickDemoLogin(2)}
                  title="Preview UI as Demo Account 2 without calling backend auth"
                  className="py-2.5 px-3 rounded-xl bg-app-canvas hover:bg-brand-indigo text-text-primary hover:text-white border border-app-border hover:border-brand-violet/50 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-accent-emerald shrink-0" />
                  <span className="truncate">Preview Account 2 (Sarah)</span>
                </button>
              </div>
            </div>
          )}

          {/* Server 422 Error Banner */}
          {serverBannerError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#3B0A0A] border border-[#FF5A4E] text-[#FDF8F5] flex items-start gap-2.5 text-xs animate-error-shake"
            >
              <AlertCircle className="w-4 h-4 text-[#FF5A4E] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-[#FF5A4E]">
                  Laravel 422 Unprocessable Entity
                </p>
                <p className="text-[#FDF8F5]/90 leading-relaxed">
                  {serverBannerError}
                </p>
              </div>
            </div>
          )}

          {/* Success Authentication Toast/Banner */}
          {successBanner && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-accent-emerald/15 border border-accent-emerald text-text-primary flex items-center gap-2.5 text-xs shadow-md"
            >
              <CheckCircle2 className="w-4 h-4 text-accent-emerald shrink-0" />
              <span className="font-medium leading-relaxed">{successBanner}</span>
            </div>
          )}

          {/* Main Authentication Form */}
          <form onSubmit={handleSubmitForm} noValidate className="space-y-4">
            {mode === 'register' && (
              <FormInput
                id="auth-name"
                name="name"
                label="Full Name"
                value={name}
                onChange={(val) => {
                  setName(val);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }
                }}
                onBlur={handleBlurName}
                placeholder="e.g. Alex Mercer"
                required
                disabled={isSubmitting}
                error={fieldErrors.name}
                shakeKey={shakeKey}
                icon={<UserIcon className="w-4 h-4" />}
                autoComplete="name"
              />
            )}

            <FormInput
              id="auth-email"
              name="email"
              type="email"
              dir="ltr"
              label="Work Email Address"
              value={email}
              onChange={(val) => {
                setEmail(val);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                }
              }}
              onBlur={handleBlurEmail}
              placeholder="architect@emberchat.dev"
              required
              disabled={isSubmitting}
              error={fieldErrors.email}
              shakeKey={shakeKey}
              icon={<Mail className="w-4 h-4" />}
              autoComplete="email"
            />

            {/* Avatar / Color Ring Preset Selector (Register Mode Only) */}
            {mode === 'register' && (
              <div className="space-y-2 select-none">
                <span className="block text-xs font-semibold text-text-primary">
                  Profile Accent Ring (Cyber-Glass Palette)
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {AVATAR_COLOR_PRESETS.map((preset) => {
                    const isSelected = selectedPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedPresetId(preset.id)}
                        aria-label={preset.label}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-app-canvas border-accent-emerald ring-2 ring-accent-emerald/40'
                            : 'bg-app-canvas/60 border-app-border hover:border-brand-indigo'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                          style={{
                            backgroundColor: preset.bgStartHex,
                            boxShadow: `0 0 0 2px ${preset.ringColorHex}`,
                          }}
                        >
                          {isSelected ? <Check className="w-3.5 h-3.5" /> : null}
                        </span>
                        <span className="text-[10px] text-muted-gray truncate w-full text-center">
                          {preset.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <FormInput
              id="auth-password"
              name="password"
              type="password"
              dir="ltr"
              label="Password"
              value={password}
              onChange={(val) => {
                setPassword(val);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              onBlur={handleBlurPassword}
              placeholder="••••••••••••"
              required
              disabled={isSubmitting}
              error={fieldErrors.password}
              shakeKey={shakeKey}
              icon={<Lock className="w-4 h-4" />}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />

            {mode === 'register' && (
              <PasswordStrengthMeter password={password} />
            )}

            {mode === 'register' && (
              <FormInput
                id="auth-password-confirm"
                name="password_confirmation"
                type="password"
                dir="ltr"
                label="Confirm Password"
                value={passwordConfirmation}
                onChange={(val) => {
                  setPasswordConfirmation(val);
                  if (fieldErrors.password_confirmation) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password_confirmation: '',
                    }));
                  }
                }}
                onBlur={handleBlurConfirmPassword}
                placeholder="••••••••••••"
                required
                disabled={isSubmitting}
                error={fieldErrors.password_confirmation}
                shakeKey={shakeKey}
                icon={<Lock className="w-4 h-4" />}
                autoComplete="new-password"
              />
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between gap-2 pt-0.5 select-none">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-muted-gray hover:text-text-primary">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="sr-only peer"
                  />
                  <span
                    className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                      rememberMe
                        ? 'bg-accent-emerald border-accent-emerald text-[#0F1117]'
                        : 'bg-app-canvas border-app-border'
                    }`}
                  >
                    {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotError(null);
                    setForgotSuccess(null);
                    setIsForgotModalOpen(true);
                  }}
                  className="text-xs font-semibold text-brand-indigo dark:text-accent-emerald hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {/* Main Submit CTA Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-brand-indigo hover:bg-brand-violet disabled:opacity-65 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer shadow-indigo-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-emerald"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-accent-emerald" />
                  <span>{authStepLabel}</span>
                </>
              ) : (
                <>
                  <span>
                    {mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {isDemoModeEnabled && (
            <>
              {/* Divider */}
              <div className="relative flex items-center justify-center py-1 select-none">
                <div className="h-px w-full bg-app-border" />
                <span className="px-3 bg-app-surface text-[11px] text-muted-gray whitespace-nowrap">
                  Laravel Validation Error Sandbox
                </span>
                <div className="h-px w-full bg-app-border" />
              </div>

              {/* Laravel 422 Unprocessable Entity Simulation Control */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-app-canvas border border-app-border">
                <label className="flex items-center gap-2 text-xs text-muted-gray cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={simulate422Mode}
                    onChange={(e) => setSimulate422Mode(e.target.checked)}
                    className="accent-brand-indigo w-3.5 h-3.5"
                  />
                  <span>Return 422 error on submit</span>
                </label>

                <button
                  type="button"
                  onClick={handleTriggerLaravel422Simulation}
                  className="px-3 py-1.5 rounded-lg bg-[#3B0A0A] hover:bg-brand-indigo text-[#FDF8F5] border border-[#FF5A4E]/60 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Simulate Laravel 422 (Duplicate Email)
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer Info */}
        <footer className="max-w-lg w-full mx-auto text-center text-[11px] text-muted-gray space-y-1">
          <p>Configured for Laravel Sanctum &amp; Reverb API endpoints</p>
          <p className="font-mono text-[10px] text-muted-gray">
            GET /sanctum/csrf-cookie · POST /api/login · POST /api/register
          </p>
        </footer>
      </main>

      {/* Column 2: Visual Brand Showcase (Right Side on Desktop, Hidden on Mobile) */}
      <AuthShowcasePanel />

      {/* Forgot Password Modal (`POST /forgot-password`) */}
      {isForgotModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reset password"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-app-surface border border-app-border shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-brand-indigo text-white flex items-center justify-between">
              <h2 className="text-sm font-bold">
                Reset Password (Laravel Sanctum / Fortify)
              </h2>
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                aria-label="Close reset password modal"
                className="p-1 rounded-lg text-indigo-100 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleForgotSubmit} noValidate className="p-5 space-y-4">
              <p className="text-xs text-muted-gray leading-relaxed">
                Enter your account email address and Laravel will dispatch a secure password reset link.
              </p>

              <FormInput
                id="forgot-email"
                name="forgot_email"
                type="email"
                dir="ltr"
                label="Account Email"
                value={forgotEmail}
                onChange={(val) => {
                  setForgotEmail(val);
                  if (forgotError) setForgotError(null);
                }}
                placeholder="architect@emberchat.dev"
                required
                disabled={isSendingReset}
                error={forgotError}
                icon={<Mail className="w-4 h-4" />}
              />

              {forgotSuccess && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-accent-emerald/15 border border-accent-emerald text-text-primary text-xs flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-accent-emerald shrink-0" />
                  <span>{forgotSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-app-canvas text-muted-gray hover:text-text-primary border border-app-border"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingReset}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-indigo hover:bg-brand-violet text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isSendingReset ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <span>Send Reset Link</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Complete Password Reset Modal (`/reset-password?token=...&email=...`) */}
      {resetParams && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Complete password reset"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-app-surface border border-app-border shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-brand-indigo text-white flex items-center justify-between">
              <h2 className="text-sm font-bold">
                Set New Password (`POST /api/reset-password`)
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.history.replaceState({}, '', '/');
                  }
                  setResetParams(null);
                }}
                aria-label="Close new password dialog"
                className="p-1 rounded-lg text-indigo-100 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleCompleteResetSubmit}
              noValidate
              className="p-5 space-y-4"
            >
              <FormInput
                id="reset-email"
                name="reset_email"
                type="email"
                dir="ltr"
                label="Account Email"
                value={resetParams.email}
                onChange={(val) =>
                  setResetParams((prev) =>
                    prev ? { ...prev, email: val } : prev
                  )
                }
                required
                disabled={isCompletingReset}
                icon={<Mail className="w-4 h-4" />}
              />

              <FormInput
                id="reset-password"
                name="reset_password"
                type="password"
                dir="ltr"
                label="New Password"
                value={resetPassword}
                onChange={(val) => {
                  setResetPassword(val);
                  if (resetError) setResetError(null);
                }}
                required
                disabled={isCompletingReset}
                icon={<Lock className="w-4 h-4" />}
                autoComplete="new-password"
              />

              <PasswordStrengthMeter password={resetPassword} />

              <FormInput
                id="reset-password-confirm"
                name="reset_password_confirmation"
                type="password"
                dir="ltr"
                label="Confirm New Password"
                value={resetPasswordConfirm}
                onChange={(val) => {
                  setResetPasswordConfirm(val);
                  if (resetError) setResetError(null);
                }}
                required
                disabled={isCompletingReset}
                error={resetError}
                icon={<Lock className="w-4 h-4" />}
                autoComplete="new-password"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.history.replaceState({}, '', '/');
                    }
                    setResetParams(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-app-canvas text-muted-gray hover:text-text-primary border border-app-border"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCompletingReset}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-indigo hover:bg-brand-violet text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isCompletingReset ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
