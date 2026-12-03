import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  KeyRound,
  Loader2,
  Moon,
  Palette,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AccentColorHex,
  ProfileValidationErrors,
  UpdatePasswordPayload,
  UpdateProfilePayload,
  UserProfile,
} from '../../types/user';
import {
  ACCENT_COLOR_OPTIONS,
  extractInitials,
  generateDynamicAvatarSvgDataUri,
} from '../../hooks/useUserProfile';

export interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  isSavingProfile: boolean;
  isSavingPassword: boolean;
  fieldErrors: ProfileValidationErrors;
  saveSuccessMessage: string | null;
  onClearFeedback: () => void;
  simulate422Error: boolean;
  onToggleSimulate422: (enabled: boolean) => void;
  onSelectAccentColorRealtime: (hex: AccentColorHex) => void;
  onSaveProfile: (payload: UpdateProfilePayload) => Promise<boolean>;
  onUpdatePassword: (payload: UpdatePasswordPayload) => Promise<boolean>;
}

const BIO_PRESETS = [
  'Building high-throughput real-time messaging platforms',
  'Staff Frontend Architect · Online on Reverb',
  'Reviewing architecture PRs & WebSocket telemetry',
];

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  isSavingProfile,
  isSavingPassword,
  fieldErrors,
  saveSuccessMessage,
  onClearFeedback,
  simulate422Error,
  onToggleSimulate422,
  onSelectAccentColorRealtime,
  onSaveProfile,
  onUpdatePassword,
}) => {
  const [activeTab, setActiveTab] = useState<'identity' | 'security'>('identity');

  // Identity & Customization form state
  const [name, setName] = useState<string>(userProfile.name);
  const [bio, setBio] = useState<string>(userProfile.bio);
  const [accentColor, setAccentColor] = useState<AccentColorHex>(
    userProfile.accentColor
  );
  const [soundAlerts, setSoundAlerts] = useState<boolean>(
    userProfile.preferences.soundAlerts
  );
  const [desktopNotifications, setDesktopNotifications] = useState<boolean>(
    userProfile.preferences.desktopNotifications
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(
    userProfile.preferences.theme
  );

  // Password Change form state
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  // Keep draft inputs synced when modal opens or user switches
  useEffect(() => {
    if (isOpen) {
      setName(userProfile.name);
      setBio(userProfile.bio);
      setAccentColor(userProfile.accentColor);
      setSoundAlerts(userProfile.preferences.soundAlerts);
      setDesktopNotifications(userProfile.preferences.desktopNotifications);
      setTheme(userProfile.preferences.theme);
    }
  }, [isOpen, userProfile]);

  if (!isOpen) return null;

  const liveAvatarPreviewUri = generateDynamicAvatarSvgDataUri(
    name || userProfile.name,
    accentColor
  );
  const liveInitials = extractInitials(name || userProfile.name);

  // Real-time password matching check
  const hasTypedNewPasswords =
    newPassword.length > 0 || confirmPassword.length > 0;
  const isNewPasswordMatching =
    newPassword.length >= 8 && newPassword === confirmPassword;
  const isNewPasswordMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  const handleSelectSwatch = (hex: AccentColorHex) => {
    setAccentColor(hex);
    onClearFeedback();
    // Immediately update accent color across the entire chat UI in real time
    onSelectAccentColorRealtime(hex);
  };

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveProfile({
      name,
      bio,
      accentColor,
      preferences: {
        soundAlerts,
        desktopNotifications,
        theme,
      },
    });
  };

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onUpdatePassword({
      current_password: currentPassword,
      password: newPassword,
      password_confirmation: confirmPassword,
    });
    if (ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profile settings and theme customization"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        dir="ltr"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl bg-[#12141C] text-[#F8FAFC] border border-[#1E2230] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Top Modal Header */}
        <div className="px-5 py-4 bg-[#090A0F] border-b border-[#1E2230] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md"
              style={{ backgroundColor: accentColor }}
            >
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">
                  Profile &amp; Workspace Customization
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-[#10B981]/15 border border-[#10B981]/35 text-[10px] font-mono text-[#10B981]">
                  PUT /api/user/profile
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Optimistic UI synchronization for display name, status bio, and real-time accent colors
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile settings"
            className="p-2 rounded-xl bg-[#12141C] text-[#94A3B8] hover:text-white border border-[#1E2230] hover:border-[#3B82F6] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 bg-[#090A0F]/60 border-b border-[#1E2230] flex items-center justify-between gap-2 flex-wrap">
          <div role="tablist" aria-label="Profile settings tabs" className="flex items-center gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'identity'}
              onClick={() => {
                setActiveTab('identity');
                onClearFeedback();
              }}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'identity'
                  ? 'border-[#3B82F6] text-[#3B82F6] bg-[#3B82F6]/10 rounded-t-xl'
                  : 'border-transparent text-[#94A3B8] hover:text-white'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              <span>Identity &amp; Theme Accent</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'security'}
              onClick={() => {
                setActiveTab('security');
                onClearFeedback();
              }}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'security'
                  ? 'border-[#3B82F6] text-[#3B82F6] bg-[#3B82F6]/10 rounded-t-xl'
                  : 'border-transparent text-[#94A3B8] hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Security &amp; Password</span>
            </button>
          </div>

          {/* Laravel 422 Test Toggle */}
          <label className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-[#12141C] border border-[#1E2230] text-[11px] text-[#94A3B8] cursor-pointer select-none mb-1.5">
            <input
              type="checkbox"
              checked={simulate422Error}
              onChange={(e) => onToggleSimulate422(e.target.checked)}
              className="rounded border-[#1E2230] text-[#3B82F6] focus:ring-[#3B82F6]"
            />
            <span>Simulate Laravel 422 Error</span>
          </label>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Emerald #10B981 Success Notification Banner */}
          {saveSuccessMessage && (
            <div
              role="status"
              data-testid="profile-save-success"
              className="p-3.5 rounded-xl bg-[#06281E] border border-[#10B981] text-[#A7F3D0] text-xs flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
                <span className="font-medium">{saveSuccessMessage}</span>
              </div>
              <button
                type="button"
                onClick={onClearFeedback}
                className="text-[11px] text-[#10B981] hover:underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Global Validation Error Banner */}
          {Object.keys(fieldErrors).length > 0 && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#2D0A10] border border-[#F43F5E] text-[#FECDD3] text-xs flex items-start gap-2.5 animate-error-shake"
            >
              <AlertCircle className="w-4 h-4 text-[#F43F5E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-white">
                  Validation Failed (Laravel Sanctum 422 Unprocessable Entity)
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                  {Object.values(fieldErrors).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'identity' ? (
            <form onSubmit={handleSubmitProfile} className="space-y-5" noValidate>
              {/* Top Live Avatar & Outgoing Chat Bubble Preview Card */}
              <div className="p-4 rounded-2xl bg-[#090A0F] border border-[#1E2230] grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* Live Avatar Preview */}
                <div className="md:col-span-5 flex items-center gap-3.5">
                  <div className="relative shrink-0">
                    <div
                      data-testid="live-avatar-preview-ring"
                      className="w-16 h-16 rounded-full p-1 transition-all duration-200"
                      style={{
                        boxShadow: `0 0 0 3px ${accentColor}, 0 0 20px ${accentColor}55`,
                      }}
                    >
                      <img
                        src={liveAvatarPreviewUri}
                        alt={name || userProfile.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    </div>
                    <span
                      title="Online (#10B981)"
                      className="absolute bottom-0 end-0 w-4 h-4 rounded-full bg-[#10B981] border-2 border-[#090A0F]"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">
                        {name || 'Display Name'}
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono text-white"
                        style={{ backgroundColor: accentColor }}
                      >
                        {liveInitials}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] truncate mt-0.5">
                      {bio || 'No bio set'}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#10B981] mt-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Live Avatar &amp; Neon Ring Preview</span>
                    </span>
                  </div>
                </div>

                {/* Live Outgoing Message Bubble Hint Preview */}
                <div className="md:col-span-7 p-3 rounded-xl bg-[#12141C] border border-[#1E2230] flex flex-col gap-1.5">
                  <span className="text-[10px] text-[#94A3B8]">
                    Live Outgoing Message Bubble Preview:
                  </span>
                  <div
                    className="self-end max-w-full rounded-2xl rounded-ee-sm px-3.5 py-2 text-xs text-white shadow-sm transition-colors duration-200"
                    style={{
                      backgroundColor: accentColor,
                    }}
                  >
                    <p className="leading-relaxed">
                      Hey! My profile accent color updated to{' '}
                      <span className="font-mono font-bold">{accentColor}</span> in real time.
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-white/85">
                      <span>12:45</span>
                      <CheckCheck className="w-3.5 h-3.5 text-[#10B981] bg-black/25 rounded-full p-0.5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Editable Name & Bio Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="profile-name-input"
                    className="block text-xs font-semibold text-white mb-1.5"
                  >
                    Full Name <span className="text-[#3B82F6]">*</span>
                  </label>
                  <input
                    id="profile-name-input"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      onClearFeedback();
                    }}
                    placeholder="e.g. Amirhossein Aliloo"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#090A0F] text-white placeholder:text-[#64748B] border transition-all focus:outline-none focus:ring-2 ${
                      fieldErrors.name
                        ? 'border-[#F43F5E] focus:ring-[#F43F5E]'
                        : 'border-[#1E2230] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                    }`}
                  />
                  {fieldErrors.name && (
                    <p className="text-[11px] text-[#F43F5E] mt-1">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="profile-bio-input"
                    className="block text-xs font-semibold text-white mb-1.5"
                  >
                    Bio / Status Message <span className="text-[#3B82F6]">*</span>
                  </label>
                  <input
                    id="profile-bio-input"
                    type="text"
                    value={bio}
                    onChange={(e) => {
                      setBio(e.target.value);
                      onClearFeedback();
                    }}
                    placeholder="Building real-time messaging apps"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#090A0F] text-white placeholder:text-[#64748B] border transition-all focus:outline-none focus:ring-2 ${
                      fieldErrors.bio
                        ? 'border-[#F43F5E] focus:ring-[#F43F5E]'
                        : 'border-[#1E2230] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                    }`}
                  />
                  {fieldErrors.bio && (
                    <p className="text-[11px] text-[#F43F5E] mt-1">
                      {fieldErrors.bio}
                    </p>
                  )}
                </div>
              </div>

              {/* Quick Bio Status Suggestions */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-[#94A3B8]">Quick presets:</span>
                {BIO_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setBio(preset);
                      onClearFeedback();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#090A0F] hover:bg-[#1E2230] text-[#94A3B8] hover:text-white border border-[#1E2230] text-[11px] transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {/* 5-Swatch Color Preset Picker */}
              <div className="p-4 rounded-2xl bg-[#090A0F] border border-[#1E2230] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white">
                      Theme Accent &amp; Avatar Ring Picker
                    </h3>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Selecting a swatch updates outgoing bubbles, avatar rings, and active borders instantaneously
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    {accentColor}
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Select profile accent color"
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
                >
                  {ACCENT_COLOR_OPTIONS.map((swatch) => {
                    const isSelected = accentColor === swatch.hex;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${swatch.nameEn} (${swatch.hex})`}
                        data-testid={`color-swatch-${swatch.id}`}
                        onClick={() => handleSelectSwatch(swatch.hex)}
                        className={`p-2.5 rounded-xl border text-start transition-all flex flex-col gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          isSelected
                            ? 'bg-[#12141C] border-white shadow-lg scale-[1.02]'
                            : 'bg-[#12141C]/60 border-[#1E2230] hover:border-[#94A3B8]'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-sm"
                            style={{
                              backgroundColor: swatch.hex,
                              boxShadow: isSelected ? swatch.ringGlow : undefined,
                            }}
                          >
                            {isSelected && <Check className="w-4 h-4" />}
                          </span>
                          <span className="text-[10px] font-mono text-[#94A3B8]">
                            {swatch.hex}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">
                            {swatch.nameEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notification & Theme Preferences Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Sound Alerts Toggle */}
                <button
                  type="button"
                  onClick={() => setSoundAlerts((v) => !v)}
                  className={`p-3 rounded-xl border text-start transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    soundAlerts
                      ? 'bg-[#090A0F] border-[#3B82F6]/60 text-white'
                      : 'bg-[#090A0F]/60 border-[#1E2230] text-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Volume2 className="w-4 h-4 text-[#3B82F6] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">Sound Alerts</p>
                      <p className="text-[10px] text-[#94A3B8]">
                        {soundAlerts ? 'Enabled' : 'Muted'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      soundAlerts ? 'bg-[#10B981]' : 'bg-[#64748B]'
                    }`}
                  />
                </button>

                {/* Desktop Notifications Toggle */}
                <button
                  type="button"
                  onClick={() => setDesktopNotifications((v) => !v)}
                  className={`p-3 rounded-xl border text-start transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    desktopNotifications
                      ? 'bg-[#090A0F] border-[#3B82F6]/60 text-white'
                      : 'bg-[#090A0F]/60 border-[#1E2230] text-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 text-[#10B981] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">Desktop Alerts</p>
                      <p className="text-[10px] text-[#94A3B8]">
                        {desktopNotifications ? 'Enabled' : 'Disabled'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      desktopNotifications ? 'bg-[#10B981]' : 'bg-[#64748B]'
                    }`}
                  />
                </button>

                {/* Theme Preference Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
                  }
                  className="p-3 rounded-xl bg-[#090A0F] border border-[#1E2230] hover:border-[#3B82F6] text-start transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {theme === 'dark' ? (
                      <Moon className="w-4 h-4 text-[#3B82F6] shrink-0" />
                    ) : (
                      <Sun className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        Appearance
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">
                        {theme === 'dark'
                          ? 'Midnight Slate'
                          : 'Slate Light'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[#3B82F6]">
                    {theme.toUpperCase()}
                  </span>
                </button>
              </div>

              {/* Save Changes CTA Footer */}
              <div className="pt-2 border-t border-[#1E2230] flex items-center justify-between gap-3 flex-wrap">
                <span className="text-[11px] text-[#94A3B8]">
                  Last Sanctum Sync:{' '}
                  <strong className="text-white">
                    {userProfile.updatedAt ?? 'Just now'}
                  </strong>
                </span>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-[#090A0F] hover:bg-[#1E2230] text-[#94A3B8] hover:text-white border border-[#1E2230] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Close
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    data-testid="save-profile-btn"
                    className="px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-70 text-white text-xs font-bold shadow-lg shadow-[#3B82F6]/30 flex items-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                  >
                    {isSavingProfile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving to server...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* Tab 2: Account Security & Password Change Form */
            <form onSubmit={handleSubmitPassword} className="space-y-4" noValidate>
              <div className="p-4 rounded-2xl bg-[#090A0F] border border-[#1E2230] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white">
                      Update Account Password (Laravel Sanctum / Fortify)
                    </h3>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Protected endpoint <code className="font-mono">PUT /api/user/password</code> with real-time confirmation match check
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="current-password-input"
                      className="block text-xs font-semibold text-white mb-1.5"
                    >
                      Current Password <span className="text-[#3B82F6]">*</span>
                    </label>
                    <input
                      id="current-password-input"
                      type="password"
                      dir="ltr"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        onClearFeedback();
                      }}
                      placeholder="••••••••••••"
                      className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#12141C] text-white border focus:outline-none focus:ring-2 ${
                        fieldErrors.current_password
                          ? 'border-[#F43F5E] focus:ring-[#F43F5E]'
                          : 'border-[#1E2230] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                      }`}
                    />
                    {fieldErrors.current_password && (
                      <p className="text-[11px] text-[#F43F5E] mt-1">
                        {fieldErrors.current_password}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="new-password-input"
                        className="block text-xs font-semibold text-white mb-1.5"
                      >
                        New Password (min 8 characters){' '}
                        <span className="text-[#3B82F6]">*</span>
                      </label>
                      <input
                        id="new-password-input"
                        type="password"
                        dir="ltr"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          onClearFeedback();
                        }}
                        placeholder="••••••••••••"
                        className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#12141C] text-white border focus:outline-none focus:ring-2 ${
                          fieldErrors.password
                            ? 'border-[#F43F5E] focus:ring-[#F43F5E]'
                            : 'border-[#1E2230] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                        }`}
                      />
                      {fieldErrors.password && (
                        <p className="text-[11px] text-[#F43F5E] mt-1">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="confirm-password-input"
                        className="block text-xs font-semibold text-white mb-1.5"
                      >
                        Confirm New Password <span className="text-[#3B82F6]">*</span>
                      </label>
                      <input
                        id="confirm-password-input"
                        type="password"
                        dir="ltr"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          onClearFeedback();
                        }}
                        placeholder="••••••••••••"
                        className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#12141C] text-white border focus:outline-none focus:ring-2 ${
                          fieldErrors.password_confirmation || isNewPasswordMismatch
                            ? 'border-[#F43F5E] focus:ring-[#F43F5E]'
                            : isNewPasswordMatching
                            ? 'border-[#10B981] focus:ring-[#10B981]'
                            : 'border-[#1E2230] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                        }`}
                      />
                      {fieldErrors.password_confirmation && (
                        <p className="text-[11px] text-[#F43F5E] mt-1">
                          {fieldErrors.password_confirmation}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Real-time Password Match Indicator */}
                  {hasTypedNewPasswords && (
                    <div
                      className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                        isNewPasswordMatching
                          ? 'bg-[#06281E] border-[#10B981]/50 text-[#10B981]'
                          : 'bg-[#2D0A10]/60 border-[#F43F5E]/40 text-[#FECDD3]'
                      }`}
                    >
                      {isNewPasswordMatching ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>
                            New passwords match and meet minimum length requirements.
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 shrink-0 text-[#F43F5E]" />
                          <span>
                            {newPassword.length < 8
                              ? 'New password must be at least 8 characters.'
                              : 'Password confirmation does not match yet.'}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-[#1E2230] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('identity')}
                  className="px-4 py-2.5 rounded-xl bg-[#090A0F] hover:bg-[#1E2230] text-[#94A3B8] hover:text-white border border-[#1E2230] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Back to Identity
                </button>

                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-70 text-white text-xs font-bold shadow-lg shadow-[#3B82F6]/30 flex items-center gap-2 transition-all cursor-pointer"
                >
                  {isSavingPassword ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Update Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
