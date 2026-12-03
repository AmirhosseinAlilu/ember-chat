import type {
  AvatarPreset,
  LaravelValidationError,
  LoginCredentials,
  PasswordStrengthResult,
  RegisterPayload,
} from '../types/auth';

export const AVATAR_COLOR_PRESETS: AvatarPreset[] = [
  {
    id: 'preset-indigo',
    label: 'Electric Indigo (#6366F1)',
    ringColorHex: '#6366F1',
    bgStartHex: '#6366F1',
    bgEndHex: '#8B5CF6',
  },
  {
    id: 'preset-violet',
    label: 'Cyber Violet (#8B5CF6)',
    ringColorHex: '#8B5CF6',
    bgStartHex: '#8B5CF6',
    bgEndHex: '#6366F1',
  },
  {
    id: 'preset-emerald',
    label: 'Emerald Neon (#10B981)',
    ringColorHex: '#10B981',
    bgStartHex: '#059669',
    bgEndHex: '#10B981',
  },
  {
    id: 'preset-slate',
    label: 'Titanium Slate (#94A3B8)',
    ringColorHex: '#94A3B8',
    bgStartHex: '#1E293B',
    bgEndHex: '#475569',
  },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Full name is required.';
  }
  if (trimmed.length < 3) {
    return 'Full name must be at least 3 characters.';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string
): string | null {
  if (!confirmation) {
    return 'Please confirm your password.';
  }
  if (password !== confirmation) {
    return 'Password confirmation does not match.';
  }
  return null;
}

/**
 * 4-Bar Live Password Strength Calculator (Cyber-Glass / Electric Indigo system):
 * - Level 1 (Weak): 1 bar in #EF4444 ('Weak')
 * - Level 2 (Fair): 2 bars in #6366F1 ('Fair')
 * - Level 3 (Good): 3 bars in #8B5CF6 ('Good')
 * - Level 4 (Strong): 4 glowing bars in #10B981 with check icon ('Strong')
 */
export function calculatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpperOrLower: /[a-z]/.test(password) && /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^a-zA-Z0-9\s]/.test(password),
  };

  if (!password) {
    return {
      score: 0,
      label: 'None',
      colorHex: '#272A35',
      isStrong: false,
      checks,
    };
  }

  let rawScore = 0;
  if (checks.minLength) rawScore += 1;
  if (checks.hasUpperOrLower) rawScore += 1;
  if (checks.hasNumber) rawScore += 1;
  if (checks.hasSpecial) rawScore += 1;

  // Ensure any non-empty password has at least score 1 (Weak)
  const score = Math.max(1, rawScore) as 1 | 2 | 3 | 4;

  if (score === 1) {
    return {
      score: 1,
      label: 'Weak',
      colorHex: '#EF4444',
      isStrong: false,
      checks,
    };
  }

  if (score === 2) {
    return {
      score: 2,
      label: 'Fair',
      colorHex: '#6366F1',
      isStrong: false,
      checks,
    };
  }

  if (score === 3) {
    return {
      score: 3,
      label: 'Good',
      colorHex: '#8B5CF6',
      isStrong: false,
      checks,
    };
  }

  return {
    score: 4,
    label: 'Strong',
    colorHex: '#10B981',
    isStrong: true,
    checks,
  };
}

export function validateLoginForm(
  credentials: LoginCredentials
): Record<string, string> {
  const errors: Record<string, string> = {};
  const emailErr = validateEmail(credentials.email);
  const passErr = validatePassword(credentials.password);

  if (emailErr) errors.email = emailErr;
  if (passErr) errors.password = passErr;

  return errors;
}

export function validateRegisterForm(
  payload: RegisterPayload
): Record<string, string> {
  const errors: Record<string, string> = {};
  const nameErr = validateName(payload.name);
  const emailErr = validateEmail(payload.email);
  const passErr = validatePassword(payload.password);
  const confirmErr = validatePasswordConfirmation(
    payload.password,
    payload.password_confirmation
  );

  if (nameErr) errors.name = nameErr;
  if (emailErr) errors.email = emailErr;
  if (passErr) errors.password = passErr;
  if (confirmErr) errors.password_confirmation = confirmErr;

  return errors;
}

/**
 * Maps a Laravel 422 Unprocessable Entity response `{ message, errors: Record<string, string[]> }`
 * to a flat field error dictionary for instant form rendering.
 */
export function mapLaravel422Errors(
  laravelError: LaravelValidationError
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const [field, messages] of Object.entries(laravelError.errors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      mapped[field] = messages[0];
    }
  }
  return mapped;
}

/**
 * Generates a simulated Laravel 422 response when email is already registered or credentials fail.
 */
export function createSimulatedLaravel422Response(
  mode: 'login' | 'register',
  email: string
): LaravelValidationError {
  if (mode === 'register') {
    return {
      message: 'The given data was invalid (Laravel 422 Unprocessable Entity).',
      errors: {
        email: [
          `The email "${email || 'user@emberchat.dev'}" has already been taken. (Rule::unique('users', 'email'))`,
        ],
      },
    };
  }

  return {
    message: 'Authentication failed (Laravel Sanctum 422 Unprocessable Entity).',
    errors: {
      email: [
        'The provided credentials do not match our records or the account is rate-limited.',
      ],
    },
  };
}
