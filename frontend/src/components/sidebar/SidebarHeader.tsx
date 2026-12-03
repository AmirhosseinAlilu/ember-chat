import React from 'react';
import { Search, Settings, X } from 'lucide-react';
import type { ConversationFilter, NavRailSection } from '../../types/chat';
import type { UserProfile } from '../../types/user';

export interface SidebarHeaderProps {
  userProfile: UserProfile;
  onOpenProfileSettings: () => void;
  activeFilter: ConversationFilter;
  onChangeFilter: (filter: ConversationFilter) => void;
  activeRailSection: NavRailSection;
  onResetRailSection: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const SidebarHeader: React.FC<SidebarHeaderProps> = ({
  userProfile,
  onOpenProfileSettings,
  activeFilter,
  onChangeFilter,
  activeRailSection,
  onResetRailSection,
  searchQuery,
  onSearchChange,
}) => {
  const filterTabs: Array<{ id: ConversationFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread' },
    { id: 'groups', label: 'Channels' },
  ];

  return (
    <div className="p-3.5 border-b border-app-border space-y-3 bg-app-surface/95 backdrop-blur-md sticky top-0 z-10">
      {/* User Identity Card with Dynamic Accent Ring, Online Emerald Badge & Settings Gear Trigger */}
      <div
        className="p-2.5 rounded-xl bg-app-canvas/85 border border-app-border flex items-center justify-between gap-2.5 transition-all"
        style={{
          borderColor: `${userProfile.accentColor}40`,
        }}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={onOpenProfileSettings}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenProfileSettings();
            }
          }}
          aria-label="View and edit user profile"
          className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer group focus-visible:outline-none"
        >
          {/* Avatar with Dynamic Accent Ring & Emerald Online Status Badge */}
          <div className="relative shrink-0">
            <div
              className="w-10 h-10 rounded-full p-0.5 overflow-hidden transition-transform group-hover:scale-105"
              style={{
                boxShadow: `0 0 0 2px ${userProfile.accentColor}`,
              }}
            >
              <img
                src={userProfile.avatarUrl}
                alt={userProfile.name}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover bg-app-surface"
              />
            </div>
            <span
              title="Online (Connected to Reverb WebSocket)"
              className="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full bg-[#10B981] border-2 border-app-canvas"
            />
          </div>

          {/* Name & Live Bio / Status Preview */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                data-testid="sidebar-user-name"
                className="text-xs font-bold text-text-primary truncate group-hover:text-white transition-colors"
              >
                {userProfile.name}
              </span>
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: userProfile.accentColor }}
                title={`Profile Accent: ${userProfile.accentColor}`}
              />
            </div>
            <p
              data-testid="sidebar-user-bio"
              className="text-[11px] text-muted-gray truncate mt-0.5"
            >
              {userProfile.bio}
            </p>
          </div>
        </div>

        {/* Settings Gear Icon Trigger */}
        <button
          type="button"
          onClick={onOpenProfileSettings}
          aria-label="Profile & customization settings"
          title="Profile & Customization (PUT /api/user/profile)"
          className="px-2.5 py-2 rounded-xl bg-app-surface hover:bg-[#3B82F6] text-muted-gray hover:text-white border border-app-border hover:border-[#3B82F6] transition-all flex items-center gap-1.5 text-[11px] font-semibold shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <Settings className="w-4 h-4" />
          <span className="hidden sm:inline">Profile</span>
        </button>
      </div>

      {/* Section Title & Reset Button */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h1 className="text-sm font-bold text-text-primary tracking-tight">
            {activeRailSection === 'archived'
              ? 'Archived Conversations'
              : activeRailSection === 'groups'
              ? 'Engineering & Product Channels'
              : 'EmberChat Workspace'}
          </h1>
          <p className="text-[10px] text-muted-gray">
            Laravel Reverb · Sanctum · Optimistic UI
          </p>
        </div>
        {activeRailSection !== 'chats' && (
          <button
            type="button"
            onClick={onResetRailSection}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#3B82F6] text-white hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Back to All
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-muted-gray absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search contacts, channels, or messages..."
          aria-label="Search conversations"
          className="w-full ps-10 pe-8 py-2 text-xs rounded-xl bg-app-canvas text-text-primary placeholder:text-muted-gray border border-app-border focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:border-[#3B82F6] transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-gray hover:text-text-primary p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter Tabs: All, Unread, Channels */}
      <div
        role="tablist"
        aria-label="Filter conversations"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-app-canvas border border-app-border"
      >
        {filterTabs.map((tab) => {
          const isSelected = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChangeFilter(tab.id)}
              className={`relative py-1.5 px-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                isSelected
                  ? 'bg-[#3B82F6] text-white shadow-xs'
                  : 'text-muted-gray hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
