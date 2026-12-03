import React from 'react';
import { CheckCheck, Lock, Radio, ShieldCheck, Zap } from 'lucide-react';
import { MOCK_USERS } from '../../data/mockChatData';

export const AuthShowcasePanel: React.FC = () => {
  const sarah = MOCK_USERS['u-sarah'];
  const amir = MOCK_USERS.me;

  return (
    <section
      aria-label="EmberChat real-time platform preview"
      className="hidden lg:flex lg:w-[52%] xl:w-[55%] relative overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#312E81_0%,_#1A1D24_48%,_#0F1117_100%)] text-[#F8FAFC] p-10 xl:p-14 flex-col justify-between select-none border-s border-app-border"
    >
      {/* Subtle Geometric Grid Pattern in #272A35 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(39,42,53,0.45)_1px,transparent_1px),linear-gradient(to_bottom,rgba(39,42,53,0.45)_1px,transparent_1px)] bg-[size:40px_40px]"
      />

      {/* Ambient Electric Indigo & Violet Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-brand-indigo/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 right-12 w-80 h-80 rounded-full bg-brand-violet/15 blur-3xl"
      />

      {/* Top Architecture Header */}
      <div className="relative z-10 space-y-4 max-w-xl">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent-emerald">
          <Radio className="w-4 h-4 text-accent-emerald" />
          <span>Realtime Architecture: Laravel Reverb · Echo · Sanctum</span>
        </div>

        <h2 className="text-2xl xl:text-3xl font-extrabold text-[#F8FAFC] leading-snug tracking-tight">
          Low-Latency Enterprise Messaging with Cyber-Glass UI &amp; Sanctum Security
        </h2>

        <p className="text-sm text-muted-gray leading-relaxed">
          Built for engineering and product teams: dedicated Laravel Reverb WebSockets, deterministic Optimistic UI reconciliation, and Redis-cached history hydration with live telemetry.
        </p>
      </div>

      {/* Center Interactive Preview Mockup: 2 Floating Glassmorphic Chat Bubbles + Live Typing Whisper */}
      <div className="relative z-10 my-6 space-y-4 max-w-xl w-full mx-auto">
        {/* Floating Bubble 1: Outgoing Message (Right aligned in LTR) */}
        <div className="flex items-end justify-end gap-3">
          <div className="max-w-md rounded-2xl rounded-ee-sm bg-brand-indigo/95 backdrop-blur-md border border-brand-violet/40 px-4 py-3 shadow-cyber-glass">
            <div className="flex items-center justify-between gap-4 mb-1">
              <span className="text-xs font-bold text-white">
                {amir.name}
              </span>
              <span className="text-[10px] font-mono text-indigo-100">
                POST /sanctum/csrf-cookie
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white leading-relaxed">
              Sarah, Sanctum auth and private Reverb Presence channels are wired up. Message statuses now sync across clients in milliseconds!
            </p>
            <div className="flex items-center justify-end gap-1.5 mt-2 text-[11px] text-indigo-100 tabular-nums">
              <span>10:44</span>
              <span
                title="Seen"
                className="inline-flex items-center gap-0.5 text-accent-emerald font-semibold bg-black/25 px-1.5 py-0.5 rounded-md"
              >
                <CheckCheck className="w-3.5 h-3.5 text-accent-emerald" />
              </span>
            </div>
          </div>

          <div className="w-10 h-10 rounded-full p-0.5 ring-2 ring-accent-emerald shrink-0 overflow-hidden bg-app-surface">
            <img
              src={amir.avatarUrl}
              alt={amir.name}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
        </div>

        {/* Floating Bubble 2: Incoming Message (Left aligned in LTR) */}
        <div className="flex items-end justify-start gap-3">
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-full p-0.5 ring-2 ring-accent-emerald overflow-hidden bg-app-surface">
              <img
                src={sarah.avatarUrl}
                alt={sarah.name}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <span className="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full bg-accent-emerald border-2 border-[#0F1117]" />
          </div>

          <div className="max-w-md rounded-2xl rounded-es-sm bg-[#1A1D24]/95 backdrop-blur-md border border-[#272A35] px-4 py-3 shadow-cyber-glass">
            <div className="flex items-center justify-between gap-4 mb-1">
              <span className="text-xs font-bold text-brand-violet">
                {sarah.name}
              </span>
              <span className="text-[10px] text-muted-gray">
                Lead Product Designer
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
              Looks incredible, Amirhossein! The Cyber-Glass palette with Electric Indigo (#6366F1) and Emerald (#10B981) ticks gives unbeatable contrast.
            </p>
            <div className="flex items-center justify-end mt-2 text-[11px] text-muted-gray tabular-nums">
              <span>10:45</span>
            </div>
          </div>
        </div>

        {/* Live Animated "is typing..." Whisper Badge */}
        <div className="flex items-center justify-start ps-13">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#1A1D24]/90 backdrop-blur-md border border-accent-emerald/40 text-xs text-accent-emerald shadow-md">
            <span className="font-semibold">
              Marcus Vance is typing...
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald animate-typing-dot-1" />
              <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald animate-typing-dot-2" />
              <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald animate-typing-dot-3" />
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Engineering Highlights Strip */}
      <div className="relative z-10 grid grid-cols-3 gap-4 pt-6 border-t border-[#272A35]">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-accent-emerald">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Laravel Sanctum SPA</span>
          </div>
          <p className="text-[11px] text-muted-gray leading-relaxed">
            Stateful CSRF cookie protection and Bearer token authorization for private WebSocket channels.
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-brand-violet">
            <Zap className="w-4 h-4 shrink-0" />
            <span>Zero-Flicker Optimistic UI</span>
          </div>
          <p className="text-[11px] text-muted-gray leading-relaxed">
            Instant client insertion via tempId with automatic progression to Sent and Emerald Seen states.
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-brand-indigo">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Laravel 422 Field Mapping</span>
          </div>
          <p className="text-[11px] text-muted-gray leading-relaxed">
            Direct mapping of server-side validation error payloads to accessible inline form callouts.
          </p>
        </div>
      </div>
    </section>
  );
};
