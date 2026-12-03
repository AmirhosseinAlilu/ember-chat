import React from 'react';
import {
  Archive,
  Activity,
  LogOut,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import type { NavRailSection, User } from '../types/chat';

interface MiniRailProps {
  currentUser: User;
  activeSection: NavRailSection;
  onSelectSection: (section: NavRailSection) => void;
  totalUnreadCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenTelemetry: () => void;
  onOpenProfileSettings: () => void;
  reverbLatencyMs: number;
  onLogout?: () => void;
}

export const MiniRail: React.FC<MiniRailProps> = ({
  currentUser,
  activeSection,
  onSelectSection,
  totalUnreadCount,
  isDark,
  onToggleTheme,
  onOpenTelemetry,
  onOpenProfileSettings,
  reverbLatencyMs,
  onLogout,
}) => {
  const navItems: Array<{
    id: NavRailSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'chats',
      label: 'All Conversations',
      icon: <MessageSquare className="w-5 h-5" />,
      badge: totalUnreadCount > 0 ? totalUnreadCount : undefined,
    },
    {
      id: 'groups',
      label: 'Team Channels',
      icon: <Users className="w-5 h-5" />,
    },
    {
      id: 'archived',
      label: 'Archived Chats',
      icon: <Archive className="w-5 h-5" />,
    },
  ];

  return (
    <aside
      aria-label="Primary navigation rail"
      className="w-16 shrink-0 bg-app-surface text-[#F8FAFC] border-e border-app-border flex flex-col items-center justify-between py-4 select-none z-20"
    >
      {/* Top: Current User Profile Avatar with Dynamic Accent Ring & #10B981 Online Badge */}
      <div className="flex flex-col items-center gap-5 w-full">
        <button
          type="button"
          onClick={onOpenProfileSettings}
          aria-label="Open profile settings"
          className="relative group cursor-pointer focus-visible:outline-none"
          title={`${currentUser.name} — Click for Profile Settings`}
        >
          <div
            className="w-10 h-10 rounded-full p-0.5 bg-app-canvas overflow-hidden transition-transform group-hover:scale-105"
            style={{
              boxShadow: `0 0 0 2px ${currentUser.avatarColor || '#3B82F6'}`,
            }}
          >
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
          <span
            title="Online on Laravel Reverb"
            className="absolute -bottom-0.5 -end-0.5 w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 border-app-surface"
          />
        </button>

        <div className="w-8 h-px bg-app-border" />

        {/* Navigation Icons */}
        <nav aria-label="Workspace sections" className="flex flex-col items-center gap-2.5 w-full px-2">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-label={item.label}
                title={item.label}
                className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer ${
                  isActive
                    ? 'bg-brand-indigo text-white shadow-md'
                    : 'text-muted-gray hover:text-white hover:bg-white/5'
                }`}
              >
                {item.icon}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#10B981] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <span className="absolute inset-y-2.5 -start-2 w-1 rounded-e-full bg-[#3B82F6]" />
                )}
              </button>
            );
          })}

          {/* Performance, Redis & SQL N+1 Telemetry Trigger */}
          <button
            type="button"
            onClick={onOpenTelemetry}
            aria-label="Open Reverb, Redis & SQL N+1 Telemetry HUD"
            title="Live Performance, Redis Cache & SQL N+1 Telemetry HUD"
            className="relative w-11 h-11 rounded-xl flex flex-col items-center justify-center text-[#10B981] bg-app-canvas hover:bg-[#3B82F6]/15 border border-app-border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] mt-1 cursor-pointer"
          >
            <Activity className="w-4 h-4" />
            <span className="text-[9px] font-mono tabular-nums text-muted-gray mt-0.5">
              {reverbLatencyMs}ms
            </span>
          </button>

          {/* Profile Settings Modal Trigger */}
          <button
            type="button"
            onClick={onOpenProfileSettings}
            aria-label="Profile & Theme Customization"
            title="Profile & Theme Settings (PUT /api/user/profile)"
            data-testid="rail-profile-settings-btn"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-muted-gray hover:text-white hover:bg-[#3B82F6]/20 border border-transparent hover:border-[#3B82F6]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </nav>
      </div>

      {/* Bottom: Theme Toggle + Logout */}
      <div className="flex flex-col items-center gap-2.5 w-full px-2">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode (Midnight Slate)'}
          title={isDark ? 'Light Mode' : 'Dark Mode (#090A0F)'}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-muted-gray hover:text-[#3B82F6] hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
        >
          {isDark ? <Sun className="w-5 h-5 text-[#10B981]" /> : <Moon className="w-5 h-5" />}
        </button>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out (return to login screen)"
            title="Sign Out (POST /api/logout)"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-muted-gray hover:text-[#F43F5E] hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
};
