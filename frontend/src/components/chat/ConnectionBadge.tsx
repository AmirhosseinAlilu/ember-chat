import React from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import type { ReverbConnectionState } from '../../lib/echo';

export interface ConnectionBadgeProps {
  status: ReverbConnectionState;
  reconnectAttempt?: number;
  socketId?: string;
  compact?: boolean;
  onCycleState?: (nextState: ReverbConnectionState) => void;
  onReconnect?: () => void;
}

const STATE_SEQUENCE: ReverbConnectionState[] = [
  'connected',
  'reconnecting',
  'disconnected',
];

/**
 * Visual network status indicator widget matching the Midnight Slate & Cyber Neon design system (`#090A0F`, `#12141C`, `#1E293B`):
 * - "Reverb Connected" (Emerald Green `#10B981`)
 * - "Reconnecting..." (Amber Gold `#F59E0B`)
 * - "Disconnected" (Rose Red `#EF4444`)
 */
export const ConnectionBadge: React.FC<ConnectionBadgeProps> = ({
  status,
  reconnectAttempt = 0,
  socketId,
  compact = false,
  onCycleState,
  onReconnect,
}) => {
  const handleCycleClick = () => {
    if (!onCycleState) {
      if (status === 'disconnected' && onReconnect) {
        onReconnect();
      }
      return;
    }
    const currentIndex = STATE_SEQUENCE.indexOf(status);
    const nextState = STATE_SEQUENCE[(currentIndex + 1) % STATE_SEQUENCE.length];
    onCycleState(nextState);
  };

  if (status === 'connected') {
    return (
      <button
        type="button"
        onClick={handleCycleClick}
        data-testid="connection-badge"
        data-connection-state="connected"
        aria-label="WebSocket status: Reverb Connected (Click to cycle states)"
        title={
          socketId
            ? `Reverb Connected (Socket ID: ${socketId}) — Click to test network states`
            : 'Reverb Connected — Click to test network states'
        }
        className={`inline-flex items-center gap-1.5 rounded-xl bg-[#12141C]/90 border border-[#10B981]/35 text-[#10B981] transition-all hover:border-[#10B981]/70 cursor-pointer select-none ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        } font-semibold`}
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
        </span>
        <Wifi className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
        <span className="whitespace-nowrap">Reverb Connected</span>
      </button>
    );
  }

  if (status === 'reconnecting') {
    return (
      <button
        type="button"
        onClick={handleCycleClick}
        data-testid="connection-badge"
        data-connection-state="reconnecting"
        aria-label="WebSocket status: Reconnecting..."
        title="Attempting automatic reconnect to Reverb WebSocket — Click to cycle state"
        className={`inline-flex items-center gap-1.5 rounded-xl bg-[#12141C]/95 border border-[#F59E0B]/45 text-[#F59E0B] transition-all hover:border-[#F59E0B]/80 cursor-pointer select-none ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        } font-semibold`}
      >
        <RefreshCw className="w-3.5 h-3.5 text-[#F59E0B] animate-spin shrink-0" />
        <span className="whitespace-nowrap">Reconnecting...</span>
        {reconnectAttempt > 0 && !compact && (
          <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-[#F59E0B]/15 text-[#F59E0B] tabular-nums">
            Attempt {reconnectAttempt}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={handleCycleClick}
        data-testid="connection-badge"
        data-connection-state="disconnected"
        aria-label="WebSocket status: Disconnected"
        title="Disconnected from Reverb WebSocket — Click to reconnect"
        className={`inline-flex items-center gap-1.5 rounded-xl bg-[#12141C]/95 border border-[#EF4444]/45 text-[#EF4444] transition-all hover:border-[#EF4444]/85 cursor-pointer select-none ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        } font-semibold`}
      >
        <span className="h-2 w-2 rounded-full bg-[#EF4444] shrink-0" />
        <WifiOff className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
        <span className="whitespace-nowrap">Disconnected</span>
      </button>

      {onReconnect && (
        <button
          type="button"
          onClick={onReconnect}
          data-testid="connection-badge-retry"
          aria-label="Retry Reverb connection"
          title="Reconnect immediately"
          className="p-1.5 rounded-xl bg-[#12141C] border border-[#1E293B] text-[#3B82F6] hover:border-[#3B82F6] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
