import { useCallback, useEffect, useState } from 'react';
import type {
  AccentColorHex,
  AccentColorOption,
  LaravelSanctumProfileError,
  ProfileValidationErrors,
  UpdatePasswordPayload,
  UpdateProfilePayload,
  UserProfile,
} from '../types/user';
import { escapeXml } from '../utils/chatUtils';
import { apiJsonRequest } from '../lib/api';
import { getSanctumBearerToken } from '../lib/echo';

/**
 * Curated 5-swatch Accent Color Selector matching the Midnight Slate & Cyber Neon system:
 * - Cyber Blue (#3B82F6)
 * - Emerald Neon (#10B981)
 * - Amber Gold (#F59E0B)
 * - Violet Glow (#8B5CF6)
 * - Rose Crimson (#F43F5E)
 */
export const ACCENT_COLOR_OPTIONS: AccentColorOption[] = [
  {
    id: 'cyber-blue',
    nameFa: 'Cyber Blue',
    nameEn: 'Cyber Blue',
    hex: '#3B82F6',
    ringGlow: '0 0 0 3px rgba(59, 130, 246, 0.38)',
    bubbleHintText: 'Outgoing bubbles & avatar ring styled with Cyber Blue (#3B82F6)',
  },
  {
    id: 'emerald-neon',
    nameFa: 'Emerald Neon',
    nameEn: 'Emerald Neon',
    hex: '#10B981',
    ringGlow: '0 0 0 3px rgba(16, 185, 129, 0.38)',
    bubbleHintText: 'Outgoing bubbles & avatar ring styled with Emerald Neon (#10B981)',
  },
  {
    id: 'amber-gold',
    nameFa: 'Amber Gold',
    nameEn: 'Amber Gold',
    hex: '#F59E0B',
    ringGlow: '0 0 0 3px rgba(245, 158, 11, 0.38)',
    bubbleHintText: 'Outgoing bubbles & avatar ring styled with Amber Gold (#F59E0B)',
  },
  {
    id: 'violet-glow',
    nameFa: 'Violet Glow',
    nameEn: 'Violet Glow',
    hex: '#8B5CF6',
    ringGlow: '0 0 0 3px rgba(139, 92, 246, 0.38)',
    bubbleHintText: 'Outgoing bubbles & avatar ring styled with Violet Glow (#8B5CF6)',
  },
  {
    id: 'rose-crimson',
    nameFa: 'Rose Crimson',
    nameEn: 'Rose Crimson',
    hex: '#F43F5E',
    ringGlow: '0 0 0 3px rgba(244, 63, 94, 0.38)',
    bubbleHintText: 'Outgoing bubbles & avatar ring styled with Rose Crimson (#F43F5E)',
  },
];

/**
 * Extracts 2-character uppercase initials from a full name.
 */
export function extractInitials(name: string): string {
  const withoutParens = name.replace(/\([^)]*\)/g, '').trim();
  const parts = withoutParens
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'EC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Generates an inline SVG data-URI avatar dynamically styled with the user's initials and accentColor.
 */
export function generateDynamicAvatarSvgDataUri(
  name: string,
  accentColor: AccentColorHex
): string {
  const safeInitials = escapeXml(extractInitials(name));
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(accentColor)
    ? accentColor
    : '#3B82F6';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="profGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${safeColor}" />
        <stop offset="100%" stop-color="#090A0F" />
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(#profGrad)" />
    <circle cx="60" cy="60" r="55" fill="none" stroke="${safeColor}" stroke-opacity="0.65" stroke-width="2.5" />
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#F8FAFC" font-family="Inter, sans-serif" font-weight="700" font-size="40">${safeInitials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Pure validation helper for profile identity fields (`name` and `bio`).
 */
export function validateProfileUpdate(
  payload: Pick<UpdateProfilePayload, 'name' | 'bio'>
): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};
  const trimmedName = payload.name.trim();
  const trimmedBio = payload.bio.trim();

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length < 3) {
    errors.name = 'Full name must be at least 3 characters.';
  } else if (trimmedName.length > 60) {
    errors.name = 'Full name cannot exceed 60 characters.';
  }

  if (!trimmedBio) {
    errors.bio = 'Short bio or status message is required.';
  } else if (trimmedBio.length > 160) {
    errors.bio = 'Bio must not exceed 160 characters.';
  }

  return errors;
}

/**
 * Pure validation helper for password change (`current_password`, `password`, `password_confirmation`).
 */
export function validatePasswordUpdate(
  payload: UpdatePasswordPayload
): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};

  if (!payload.current_password) {
    errors.current_password = 'Current password is required.';
  }

  if (!payload.password) {
    errors.password = 'New password is required.';
  } else if (payload.password.length < 8) {
    errors.password = 'New password must be at least 8 characters.';
  }

  if (!payload.password_confirmation) {
    errors.password_confirmation = 'Please confirm your new password.';
  } else if (payload.password !== payload.password_confirmation) {
    errors.password_confirmation = 'New password confirmation does not match.';
  }

  return errors;
}

/**
 * Maps Laravel Sanctum 422 Unprocessable Entity errors (`Record<string, string[]>`) to flat UI field errors.
 */
export function mapSanctumProfile422Errors(
  laravelError: LaravelSanctumProfileError
): ProfileValidationErrors {
  const mapped: ProfileValidationErrors = {};
  for (const [field, messages] of Object.entries(laravelError.errors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      mapped[field] = messages[0];
    }
  }
  return mapped;
}

export interface UseUserProfileOptions {
  initialProfile: UserProfile;
  onThemeChange?: (isDark: boolean) => void;
}

export function useUserProfile({
  initialProfile,
  onThemeChange,
}: UseUserProfileOptions) {
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const [isSavingPassword, setIsSavingPassword] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<ProfileValidationErrors>({});
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [simulate422Error, setSimulate422Error] = useState<boolean>(false);

  // Sync the active user's accentColor to the root CSS variable `--color-user-accent`
  // so outgoing chat bubbles, avatar rings, and active borders update in real time.
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty(
        '--color-user-accent',
        profile.accentColor
      );
    }
  }, [profile.accentColor]);

  // Sync external user changes (e.g., 1-Click Demo login switch)
  const syncFromAuthenticatedUser = useCallback(
    (partial: Partial<UserProfile>) => {
      setProfile((prev) => {
        const nextName = partial.name ?? prev.name;
        const nextAccent = (partial.accentColor ?? prev.accentColor) as AccentColorHex;
        return {
          ...prev,
          ...partial,
          initials: extractInitials(nextName),
          avatarUrl: generateDynamicAvatarSvgDataUri(nextName, nextAccent),
        };
      });
    },
    []
  );

  /**
   * Real-time swatch click handler: immediately updates the user's accent color across the entire UI.
   */
  const selectAccentColorRealtime = useCallback((accentColor: AccentColorHex) => {
    setProfile((prev) => ({
      ...prev,
      accentColor,
      avatarUrl: generateDynamicAvatarSvgDataUri(prev.name, accentColor),
    }));
  }, []);

  /**
   * Optimistic UI & Laravel Sanctum (`PUT /api/user/profile`) synchronization.
   */
  const saveProfileOptimistic = useCallback(
    async (payload: UpdateProfilePayload): Promise<boolean> => {
      setFieldErrors({});
      setSaveSuccessMessage(null);

      const clientErrors = validateProfileUpdate({
        name: payload.name,
        bio: payload.bio,
      });

      if (Object.keys(clientErrors).length > 0) {
        setFieldErrors(clientErrors);
        return false;
      }

      const previousProfile = profile;
      const trimmedName = payload.name.trim();
      const trimmedBio = payload.bio.trim();

      // 1. Optimistic UI update: immediately reflect new name, bio, accentColor, and preferences in the chat workspace
      const optimisticProfile: UserProfile = {
        ...profile,
        name: trimmedName,
        bio: trimmedBio,
        accentColor: payload.accentColor,
        initials: extractInitials(trimmedName),
        avatarUrl: generateDynamicAvatarSvgDataUri(trimmedName, payload.accentColor),
        preferences: payload.preferences,
        updatedAt: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      };

      setProfile(optimisticProfile);
      onThemeChange?.(payload.preferences.theme === 'dark');
      setIsSavingProfile(true);

      const isDemoSession =
        getSanctumBearerToken()?.startsWith('demo|') ?? false;

      if (simulate422Error) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        setIsSavingProfile(false);
        setProfile(previousProfile);
        const simulated422: LaravelSanctumProfileError = {
          message: 'The given data was invalid (422 Unprocessable Entity).',
          errors: {
            name: [
              'This display name is already claimed by another member in your organization (Rule::unique).',
            ],
            bio: ['The bio contains restricted organization keywords.'],
          },
        };
        setFieldErrors(mapSanctumProfile422Errors(simulated422));
        return false;
      }

      if (isDemoSession) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        setIsSavingProfile(false);
        setSaveSuccessMessage(
          'Profile changes updated in local preview mode.'
        );
        return true;
      }

      try {
        const res = await apiJsonRequest<LaravelSanctumProfileError>(
          '/api/user/profile',
          {
            method: 'PUT',
            body: JSON.stringify({
              name: trimmedName,
              bio: trimmedBio,
              accentColor: payload.accentColor,
              preferences: payload.preferences,
            }),
          }
        );
        setIsSavingProfile(false);

        if (!res.ok) {
          setProfile(previousProfile);
          if (res.data?.errors) {
            setFieldErrors(mapSanctumProfile422Errors(res.data));
          } else {
            setFieldErrors({
              name: res.data?.message || 'Failed to save profile changes.',
            });
          }
          return false;
        }

        setSaveSuccessMessage(
          'Profile changes saved and synchronized via PUT /api/user/profile.'
        );
        return true;
      } catch {
        setIsSavingProfile(false);
        setProfile(previousProfile);
        setFieldErrors({
          name: 'Unable to reach API server to save profile.',
        });
        return false;
      }
    },
    [profile, onThemeChange, simulate422Error]
  );

  /**
   * Password change handler (`PUT /api/user/password`) with real-time validation & 422 support.
   */
  const updatePassword = useCallback(
    async (payload: UpdatePasswordPayload): Promise<boolean> => {
      setFieldErrors({});
      setSaveSuccessMessage(null);

      const clientErrors = validatePasswordUpdate(payload);
      if (Object.keys(clientErrors).length > 0) {
        setFieldErrors(clientErrors);
        return false;
      }

      const isDemoSession =
        getSanctumBearerToken()?.startsWith('demo|') ?? false;

      setIsSavingPassword(true);

      if (simulate422Error) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        setIsSavingPassword(false);
        const simulated422: LaravelSanctumProfileError = {
          message: 'Password validation failed (422 Unprocessable Entity).',
          errors: {
            current_password: [
              'The provided current password does not match our records.',
            ],
          },
        };
        setFieldErrors(mapSanctumProfile422Errors(simulated422));
        return false;
      }

      if (isDemoSession) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        setIsSavingPassword(false);
        setSaveSuccessMessage(
          'Password format verified in local preview mode.'
        );
        return true;
      }

      try {
        const res = await apiJsonRequest<LaravelSanctumProfileError>(
          '/api/user/password',
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        );
        setIsSavingPassword(false);

        if (!res.ok) {
          if (res.data?.errors) {
            setFieldErrors(mapSanctumProfile422Errors(res.data));
          } else {
            setFieldErrors({
              current_password:
                res.data?.message || 'Unable to update password.',
            });
          }
          return false;
        }

        setSaveSuccessMessage(
          'Password updated successfully (PUT /api/user/password). Please sign in again on other devices.'
        );
        return true;
      } catch {
        setIsSavingPassword(false);
        setFieldErrors({
          current_password:
            'Unable to reach API server to update password.',
        });
        return false;
      }
    },
    [simulate422Error]
  );

  return {
    profile,
    isSettingsOpen,
    setIsSettingsOpen,
    isSavingProfile,
    isSavingPassword,
    fieldErrors,
    setFieldErrors,
    saveSuccessMessage,
    setSaveSuccessMessage,
    simulate422Error,
    setSimulate422Error,
    selectAccentColorRealtime,
    saveProfileOptimistic,
    updatePassword,
    syncFromAuthenticatedUser,
  };
}
