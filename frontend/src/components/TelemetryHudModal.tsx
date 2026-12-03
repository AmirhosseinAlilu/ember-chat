import React from 'react';
import {
  Activity,
  Database,
  Flame,
  Layers,
  Radio,
  RefreshCw,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import type { ReverbEchoEventLog, TelemetryStats } from '../types/chat';

interface TelemetryHudModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: TelemetryStats;
  logs: ReverbEchoEventLog[];
  onToggleEagerLoading: (enabled: boolean) => void;
  onToggleRedisCache: (enabled: boolean) => void;
  onInvalidateRedisCache: () => void;
  onTriggerDemoIncoming: () => void;
}

export const TelemetryHudModal: React.FC<TelemetryHudModalProps> = ({
  isOpen,
  onClose,
  stats,
  logs,
  onToggleEagerLoading,
  onToggleRedisCache,
  onInvalidateRedisCache,
  onTriggerDemoIncoming,
}) => {
  if (!isOpen) return null;

  const totalCacheOps = stats.cacheHitCount + stats.cacheMissCount;
  const hitRatio =
    totalCacheOps > 0
      ? Math.round((stats.cacheHitCount / totalCacheOps) * 100)
      : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Performance, Redis Cache & Laravel SQL N+1 Telemetry HUD"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 select-none"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-surface-elevated border border-brand-umber/60 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-brand-mahogany text-[#FDF8F5] border-b border-brand-umber/50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/30 border border-brand-amber/40 flex items-center justify-center text-brand-amber">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#FDF8F5]">
                Performance Telemetry HUD: Laravel Reverb · Redis Cache · SQL N+1
              </h2>
              <p className="text-xs text-[#D7C5B8]">
                Interactive engineering inspector for backend query count, cache orchestration &amp; WebSocket latency
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close telemetry HUD"
            className="p-2 rounded-xl text-[#D7C5B8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Top 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl bg-surface-canvas border border-brand-umber/40 space-y-1">
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>Reverb WebSocket</span>
                <Radio className="w-4 h-4 text-brand-amber" />
              </div>
              <p className="text-lg font-bold text-brand-amber font-mono tabular-nums">
                CONNECTED
              </p>
              <p className="text-[11px] font-mono text-text-muted tabular-nums">
                Socket ID: {stats.reverbSocketId}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-canvas border border-brand-umber/40 space-y-1">
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>Redis Cache Hit Ratio</span>
                <Flame className="w-4 h-4 text-brand-crimson" />
              </div>
              <p className="text-lg font-bold text-text-primary tabular-nums">
                {hitRatio}% ({stats.cacheHitCount} HIT)
              </p>
              <p className="text-[11px] text-text-muted tabular-nums">
                Cache Misses: {stats.cacheMissCount}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-canvas border border-brand-umber/40 space-y-1">
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>SQL Queries (Message Fetch)</span>
                <Database className="w-4 h-4 text-brand-amber" />
              </div>
              <p
                className={`text-lg font-bold tabular-nums ${
                  stats.lastQueryCount <= 4
                    ? 'text-brand-amber'
                    : 'text-brand-crimson'
                }`}
              >
                {stats.lastQueryCount} {stats.lastQueryCount === 1 ? 'query' : 'queries'}
              </p>
              <p className="text-[11px] text-text-muted tabular-nums">
                Unoptimized N+1 equivalent: {stats.estimatedNPlusOneQueries} queries
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-canvas border border-brand-umber/40 space-y-1">
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>API Response Latency</span>
                <Server className="w-4 h-4 text-brand-amber" />
              </div>
              <p className="text-lg font-bold text-text-primary tabular-nums">
                {stats.lastResponseLatencyMs} ms
              </p>
              <p className="text-[11px] text-text-muted">
                Cursor Pagination active
              </p>
            </div>
          </div>

          {/* Interactive Controls for Testing Caching, Invalidation, and SQL N+1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Control 1: Eloquent Eager Loading vs N+1 */}
            <div className="p-4 rounded-xl bg-surface-canvas border border-brand-umber/45 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <h3 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-brand-amber shrink-0" />
                    <span>Laravel Eloquent N+1 Simulator</span>
                  </h3>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      stats.eagerLoadingEnabled
                        ? 'text-brand-amber'
                        : 'text-brand-crimson'
                    }`}
                  >
                    · {stats.eagerLoadingEnabled ? 'Eager Loading ON' : 'N+1 Mode'}
                  </span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Compare{' '}
                  <code className="font-mono text-brand-amber">
                    Message::with([&apos;sender&apos;, &apos;replyTo&apos;, &apos;attachments&apos;])
                  </code>{' '}
                  (only 4 queries) against unoptimized lazy loading in serializer loops.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleEagerLoading(!stats.eagerLoadingEnabled)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-mahogany hover:bg-brand-crimson text-[#FDF8F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {stats.eagerLoadingEnabled
                    ? 'Switch to N+1 Mode (Simulate Degradation)'
                    : 'Enable Eager Loading (4 Optimized Queries)'}
                </button>
              </div>
            </div>

            {/* Control 2: Redis Cache Layer & Cache Invalidation */}
            <div className="p-4 rounded-xl bg-surface-canvas border border-brand-umber/45 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <h3 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-brand-crimson shrink-0" />
                    <span>Redis Cache Layer &amp; Invalidation</span>
                  </h3>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      stats.redisCacheEnabled
                        ? 'text-brand-amber'
                        : 'text-text-muted'
                    }`}
                  >
                    · {stats.redisCacheEnabled ? 'Redis Enabled' : 'Cache Bypassed'}
                  </span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Switching conversations reads message threads from{' '}
                  <code className="font-mono text-brand-amber">
                    chat:conv:messages:v1
                  </code>{' '}
                  in 3ms and evicts cleanly on new message broadcast.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleRedisCache(!stats.redisCacheEnabled)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-surface-elevated hover:bg-surface-hover text-text-primary border border-brand-umber/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {stats.redisCacheEnabled ? 'Disable Redis Cache' : 'Enable Redis Cache'}
                </button>

                <button
                  type="button"
                  onClick={onInvalidateRedisCache}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-brand-crimson hover:bg-brand-mahogany text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Flush Redis Tag</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Event & Query Stream Table */}
          <div className="rounded-xl border border-brand-umber/50 overflow-hidden bg-surface-canvas">
            <div className="px-4 py-3 bg-surface-elevated border-b border-brand-umber/40 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-text-primary">
                Live WebSocket (Reverb), Redis Cache &amp; Database Query Stream
              </span>
              <button
                type="button"
                onClick={onTriggerDemoIncoming}
                className="px-3 py-1.5 rounded-lg bg-brand-mahogany hover:bg-brand-crimson text-brand-amber hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Trigger Live Typing &amp; WS Event</span>
              </button>
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-brand-umber/25">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-surface-hover/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] text-text-muted tabular-nums shrink-0">
                      {log.timestamp}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold shrink-0 ${
                        log.direction === 'redis-cache'
                          ? 'text-brand-amber'
                          : log.direction === 'sql-query'
                          ? 'text-brand-crimson'
                          : 'text-text-primary'
                      }`}
                    >
                      [{log.event}]
                    </span>
                    <span className="text-text-secondary truncate">
                      {log.payloadSummary}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                    <span className="text-text-muted">{log.channel}</span>
                    <span className="text-brand-amber tabular-nums">
                      {log.latencyMs}ms
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
