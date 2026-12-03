import React from 'react';
import { Check, Shield } from 'lucide-react';
import { calculatePasswordStrength } from '../../utils/validation';

interface PasswordStrengthMeterProps {
  password: string;
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({
  password,
}) => {
  const strength = calculatePasswordStrength(password);
  const segments = [1, 2, 3, 4] as const;

  const getSegmentClass = (segmentIndex: 1 | 2 | 3 | 4) => {
    if (strength.score < segmentIndex) {
      return 'bg-brand-umber/25 border-brand-umber/40';
    }
    if (strength.score === 1) {
      return 'bg-brand-crimson border-brand-crimson';
    }
    if (strength.score === 2) {
      return 'bg-brand-umber border-brand-umber';
    }
    if (strength.score === 3) {
      return 'bg-brand-amber border-brand-amber';
    }
    return 'bg-brand-amber border-brand-amber shadow-[0_0_10px_rgba(16,185,129,0.55)]';
  };

  return (
    <div
      aria-label="Password strength meter"
      className="p-3 rounded-xl bg-surface-canvas/80 border border-brand-umber/35 space-y-2.5 select-none"
    >
      {/* Header Row: Strength Label & Score */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-text-secondary">
          <Shield className="w-3.5 h-3.5 text-brand-amber shrink-0" />
          <span>Password Strength:</span>
        </div>
        <div className="flex items-center gap-1 font-bold">
          {strength.isStrong && (
            <Check className="w-3.5 h-3.5 text-brand-amber shrink-0" />
          )}
          <span
            className={
              strength.score === 0
                ? 'text-text-muted'
                : strength.score === 1
                ? 'text-brand-crimson'
                : strength.score === 2
                ? 'text-text-secondary'
                : 'text-brand-mahogany dark:text-brand-amber'
            }
          >
            {strength.label} ({strength.score}/4)
          </span>
        </div>
      </div>

      {/* 4-Bar Segment Indicator */}
      <div className="grid grid-cols-4 gap-1.5" role="presentation">
        {segments.map((seg) => (
          <div
            key={seg}
            data-testid={`strength-bar-${seg}`}
            className={`h-2 rounded-full border transition-all duration-200 ${getSegmentClass(
              seg
            )}`}
          />
        ))}
      </div>

      {/* Criteria Checklist */}
      <div className="grid grid-cols-2 gap-1.5 pt-0.5 text-[11px]">
        <div
          className={`flex items-center gap-1 ${
            strength.checks.minLength
              ? 'text-brand-mahogany dark:text-brand-amber font-medium'
              : 'text-text-muted'
          }`}
        >
          <span>• At least 8 characters</span>
        </div>
        <div
          className={`flex items-center gap-1 ${
            strength.checks.hasUpperOrLower
              ? 'text-brand-mahogany dark:text-brand-amber font-medium'
              : 'text-text-muted'
          }`}
        >
          <span>• Uppercase &amp; lowercase</span>
        </div>
        <div
          className={`flex items-center gap-1 ${
            strength.checks.hasNumber
              ? 'text-brand-mahogany dark:text-brand-amber font-medium'
              : 'text-text-muted'
          }`}
        >
          <span>• Contains number (0–9)</span>
        </div>
        <div
          className={`flex items-center gap-1 ${
            strength.checks.hasSpecial
              ? 'text-brand-mahogany dark:text-brand-amber font-medium'
              : 'text-text-muted'
          }`}
        >
          <span>• Special character (!@#$)</span>
        </div>
      </div>
    </div>
  );
};
