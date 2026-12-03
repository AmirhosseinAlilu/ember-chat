import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

interface FormInputProps {
  id: string;
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
  shakeKey?: number;
  icon: React.ReactNode;
  autoComplete?: string;
  dir?: 'rtl' | 'ltr';
}

export const FormInput: React.FC<FormInputProps> = ({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  disabled = false,
  error,
  shakeKey = 0,
  icon,
  autoComplete,
  dir = 'ltr',
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordField = type === 'password';
  const effectiveType = isPasswordField ? (showPassword ? 'text' : 'password') : type;
  const hasError = Boolean(error);

  return (
    <div
      key={hasError ? `shake-${shakeKey}` : undefined}
      className={`space-y-1.5 ${hasError && shakeKey > 0 ? 'animate-error-shake' : ''}`}
    >
      {/* Top-aligned Label with required asterisk */}
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-text-primary select-none"
      >
        <span>{label}</span>
        {required && (
          <span
            aria-hidden="true"
            className="text-brand-crimson font-bold ms-1"
          >
            *
          </span>
        )}
      </label>

      {/* Input Wrapper */}
      <div className="relative">
        {/* Leading Icon at inline start */}
        <span
          className={`absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-150 ${
            hasError
              ? 'text-[#FF5A4E]'
              : isFocused
              ? 'text-brand-amber'
              : 'text-brand-umber dark:text-[#D7C5B8]/70'
          }`}
        >
          {icon}
        </span>

        <input
          id={id}
          name={name}
          type={effectiveType}
          value={value}
          dir={dir}
          disabled={disabled}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : undefined}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            onBlur?.();
          }}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full ps-10 ${
            isPasswordField ? 'pe-10' : 'pe-3.5'
          } py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-150 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed text-start ${
            type === 'email' || type === 'password' ? 'font-mono' : ''
          } ${
            hasError
              ? 'bg-[#3B0A0A]/90 text-[#FDF8F5] placeholder:text-[#D7C5B8]/60 border border-[#FF5A4E] focus:ring-2 focus:ring-[#FF5A4E]/50'
              : 'bg-surface-canvas text-text-primary placeholder:text-text-muted border border-brand-umber/60 focus:border-brand-amber focus:ring-2 focus:ring-brand-amber/40'
          }`}
        />

        {/* Password Visibility Toggle (Eye / EyeOff) at inline end */}
        {isPasswordField && (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
            className="absolute end-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-text-muted hover:text-brand-amber transition-colors cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Distinct Validation Error Callout */}
      {hasError && (
        <div
          id={`${id}-error`}
          role="alert"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#3B0A0A] border border-[#FF5A4E]/80 text-[#FDF8F5] text-[11px] leading-snug"
        >
          <AlertCircle className="w-3.5 h-3.5 text-[#FF5A4E] shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
