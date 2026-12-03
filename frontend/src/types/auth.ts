export type AuthMode = 'login' | 'register';

export interface AvatarPreset {
  id: string;
  label: string;
  ringColorHex: string;
  bgStartHex: string;
  bgEndHex: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  remember: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  avatarPresetId: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  roleTitle: string;
  avatarUrl: string;
  avatarColor: string;
  sanctumToken: string;
}

/**
 * Exact Laravel 422 Unprocessable Entity validation response contract
 * returned by Laravel Sanctum / Fortify (`POST /login`, `POST /register`).
 */
export interface LaravelValidationError {
  message: string;
  errors: Record<string, string[]>;
}

export type PasswordStrengthLevel = 0 | 1 | 2 | 3 | 4;

export interface PasswordStrengthResult {
  score: PasswordStrengthLevel;
  label: 'None' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  colorHex: string;
  isStrong: boolean;
  checks: {
    minLength: boolean;
    hasUpperOrLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}
