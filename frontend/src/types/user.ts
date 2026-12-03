export type AccentColorHex =
  | '#3B82F6' // Cyber Blue
  | '#10B981' // Emerald Neon
  | '#F59E0B' // Amber Gold
  | '#8B5CF6' // Violet Glow
  | '#F43F5E'; // Rose Crimson

export interface AccentColorOption {
  id: string;
  nameFa: string;
  nameEn: string;
  hex: AccentColorHex;
  ringGlow: string;
  bubbleHintText: string;
}

export interface UserPreferences {
  soundAlerts: boolean;
  desktopNotifications: boolean;
  theme: 'dark' | 'light';
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  bio: string;
  avatarUrl: string;
  initials: string;
  accentColor: AccentColorHex;
  presence: 'online' | 'offline' | 'busy';
  preferences: UserPreferences;
  updatedAt?: string;
}

export interface UpdateProfilePayload {
  name: string;
  bio: string;
  accentColor: AccentColorHex;
  preferences: UserPreferences;
}

export interface UpdatePasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export type ProfileValidationErrors = Record<string, string>;

export interface LaravelSanctumProfileError {
  message: string;
  errors: Record<string, string[]>;
}
