import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useChatState } from './hooks/useChatState';
import {
  extractInitials,
  generateDynamicAvatarSvgDataUri,
  useUserProfile,
} from './hooks/useUserProfile';
import { useGroupManagement } from './hooks/useGroupManagement';
import { setSanctumBearerToken } from './lib/echo';
import { apiJsonRequest } from './lib/api';
import { AuthenticatedImage } from './components/AuthenticatedMedia';
import type { AuthUser } from './types/auth';
import type { User } from './types/chat';
import type { AccentColorHex } from './types/user';
import { MiniRail } from './components/MiniRail';
import { ChatSidebar } from './components/chat/ChatSidebar';
import { ChatWindow } from './components/chat/ChatWindow';
import { GroupSettingsModal } from './components/chat/GroupSettingsModal';
import { ContactInfoDrawer } from './components/ContactInfoDrawer';
import { TelemetryHudModal } from './components/TelemetryHudModal';
import { ProfileSettingsModal } from './components/settings/ProfileSettingsModal';
import { AuthPage } from './components/auth/AuthPage';

export default function App() {
  // Authentication state must start null (never bypassed via URL parameters)
  const [authenticatedUser, setAuthenticatedUser] = useState<AuthUser | null>(
    null
  );
  const [verificationNotice, setVerificationNotice] = useState<string | null>(
    null
  );

  const {
    isLiveSession,
    currentUser,
    usersById,
    conversations,
    allConversations,
    activeConversation,
    activeMessages,
    activeFilter,
    setActiveFilter,
    activeRailSection,
    setActiveRailSection,
    rawSearchQuery,
    setRawSearchQuery,
    chatSearchQuery,
    setChatSearchQuery,
    isChatSearchOpen,
    setIsChatSearchOpen,
    replyingTo,
    setReplyingTo,
    isInfoDrawerOpen,
    setIsInfoDrawerOpen,
    isTelemetryModalOpen,
    setIsTelemetryModalOpen,
    isLoadingOlder,
    loadOlderMessages,
    selectConversation,
    sendMessage,
    toggleReaction,
    togglePinConversation,
    toggleArchiveConversation,
    syncConversationGroup,
    removeConversationGroup,
    totalUnreadCount,
    onlineUsers,
    typingStatus,
    isSimulatingDemo,
    connectionState,
    socketId,
    reconnectAttempt,
    sendTypingWhisper,
    simulateConnectionState,
    triggerReconnect,
    triggerDemoIncomingMessage,
    telemetryStats,
    eventLogs,
    setEagerLoadingEnabled,
    setRedisCacheEnabled,
    invalidateRedisCache,
  } = useChatState({ authenticatedUser });

  // Dark Mode (#090A0F Midnight Slate) default with Slate Light Mode toggle
  const [isDark, setIsDark] = useState<boolean>(true);
  // Responsive mobile view switcher ('list' | 'chat')
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('chat');
  // Image Lightbox state
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    title: string;
  } | null>(null);

  // Interactive User Profile & Customization state hook (`PUT /api/user/profile`)
  const {
    profile: userProfile,
    isSettingsOpen: isProfileSettingsOpen,
    setIsSettingsOpen: setIsProfileSettingsOpen,
    isSavingProfile,
    isSavingPassword,
    fieldErrors: profileFieldErrors,
    setFieldErrors: setProfileFieldErrors,
    saveSuccessMessage: profileSaveSuccess,
    setSaveSuccessMessage: setProfileSaveSuccess,
    simulate422Error: simulateProfile422,
    setSimulate422Error: setSimulateProfile422,
    selectAccentColorRealtime,
    saveProfileOptimistic,
    updatePassword,
    syncFromAuthenticatedUser,
  } = useUserProfile({
    initialProfile: {
      id: currentUser.id,
      name: currentUser.name,
      email: 'amir@emberchat.dev',
      roleTitle: currentUser.roleTitle,
      bio: 'Building high-throughput real-time messaging platforms',
      avatarUrl: generateDynamicAvatarSvgDataUri(currentUser.name, '#3B82F6'),
      initials: extractInitials(currentUser.name),
      accentColor: '#3B82F6',
      presence: 'online',
      preferences: {
        soundAlerts: true,
        desktopNotifications: true,
        theme: 'dark',
      },
    },
    onThemeChange: (dark) => setIsDark(dark),
  });

  // Group Management & Member Administration state hook (`PUT /api/groups/{id}`)
  const {
    activeGroup,
    isGroupSettingsOpen,
    setIsGroupSettingsOpen,
    openGroupSettings,
    isAddMemberModalOpen,
    setIsAddMemberModalOpen,
    isSavingGroup,
    groupErrors,
    setGroupErrors,
    groupFeedback,
    setGroupFeedback,
    updateGroupSettingsOptimistic,
    changeMemberRoleOptimistic,
    removeMemberOptimistic,
    addMembersOptimistic,
    leaveOrDeleteGroupOptimistic,
  } = useGroupManagement({
    conversations: allConversations,
    isLiveSession,
    onSyncConversationGroup: syncConversationGroup,
    onRemoveConversationGroup: removeConversationGroup,
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Synchronize userProfile and Sanctum token when user logs in via AuthPage
  const handleAuthenticated = (authUser: AuthUser) => {
    setAuthenticatedUser(authUser);
    setSanctumBearerToken(authUser.sanctumToken);
    const validHexes: AccentColorHex[] = [
      '#3B82F6',
      '#10B981',
      '#F59E0B',
      '#8B5CF6',
      '#F43F5E',
    ];
    const pickedHex: AccentColorHex = validHexes.includes(
      authUser.avatarColor as AccentColorHex
    )
      ? (authUser.avatarColor as AccentColorHex)
      : '#3B82F6';

    syncFromAuthenticatedUser({
      name: authUser.name,
      email: authUser.email,
      roleTitle: authUser.roleTitle,
      accentColor: pickedHex,
    });
  };

  const effectiveCurrentUser: User = useMemo(() => {
    return {
      ...currentUser,
      name: userProfile.name,
      roleTitle: userProfile.roleTitle,
      bio: userProfile.bio,
      avatarUrl: userProfile.avatarUrl,
      avatarColor: userProfile.accentColor,
    };
  }, [currentUser, userProfile]);

  const handleSelectConversation = (convId: string) => {
    selectConversation(convId);
    setMobileView('chat');
  };

  const handleOpenGroupSettingsFromHeader = () => {
    if (activeConversation.type === 'group') {
      openGroupSettings(activeConversation.id);
    } else {
      // Switch to the primary architecture group and open its Group Settings modal
      selectConversation('conv-architecture-group');
      openGroupSettings('conv-architecture-group');
    }
  };

  // Render the Authentication Module (Login, Register, Forgot/Reset Password)
  if (!authenticatedUser) {
    return (
      <AuthPage
        onAuthenticated={handleAuthenticated}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />
    );
  }

  const handleResendVerification = async () => {
    const res = await apiJsonRequest<{ message?: string }>(
      '/api/email/verification-notification',
      { method: 'POST' }
    ).catch(() => null);
    setVerificationNotice(
      res?.data?.message ||
        'Verification link requested. Check your email or application mail log.'
    );
  };

  return (
    <div
      dir="ltr"
      className="h-screen w-screen overflow-hidden bg-app-canvas text-text-primary flex flex-col font-sans"
    >
      {isLiveSession && authenticatedUser.emailVerified === false && (
        <div
          role="status"
          className="px-4 py-1.5 bg-brand-indigo/20 border-b border-brand-indigo/40 text-xs flex items-center justify-between gap-3 shrink-0"
        >
          <span className="text-text-primary truncate">
            {verificationNotice ||
              'Please verify your email address to secure account recovery.'}
          </span>
          <button
            type="button"
            onClick={handleResendVerification}
            className="px-2.5 py-0.5 rounded-lg bg-brand-indigo hover:bg-brand-violet text-white font-semibold text-[11px] shrink-0 cursor-pointer"
          >
            Resend verification link
          </button>
        </div>
      )}
      <div className="flex-1 min-h-0 flex w-full overflow-hidden">
      {/* Column 1: Far-Left Navigation Rail */}
      <MiniRail
        currentUser={effectiveCurrentUser}
        activeSection={activeRailSection}
        onSelectSection={(sec) => {
          if (sec === 'telemetry') {
            setIsTelemetryModalOpen(true);
          } else {
            setActiveRailSection(sec);
            setMobileView('list');
          }
        }}
        totalUnreadCount={totalUnreadCount}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenTelemetry={() => setIsTelemetryModalOpen(true)}
        onOpenProfileSettings={() => {
          setProfileFieldErrors({});
          setProfileSaveSuccess(null);
          setIsProfileSettingsOpen(true);
        }}
        reverbLatencyMs={telemetryStats.lastResponseLatencyMs}
        onLogout={() => {
          void apiJsonRequest('/api/logout', { method: 'POST' }).catch(() => {});
          setSanctumBearerToken(null);
          setAuthenticatedUser(null);
        }}
      />

      {/* Column 2: Conversations Sidebar (336px–356px on desktop, full width on mobile list view) */}
      <div
        className={`${
          mobileView === 'list' ? 'flex flex-1 md:flex-initial' : 'hidden md:flex'
        } h-full`}
      >
        <ChatSidebar
          userProfile={userProfile}
          onOpenProfileSettings={() => {
            setProfileFieldErrors({});
            setProfileSaveSuccess(null);
            setIsProfileSettingsOpen(true);
          }}
          conversations={conversations}
          activeConversationId={activeConversation.id}
          onSelectConversation={handleSelectConversation}
          activeFilter={activeFilter}
          onChangeFilter={setActiveFilter}
          activeRailSection={activeRailSection}
          onResetRailSection={() => setActiveRailSection('chats')}
          searchQuery={rawSearchQuery}
          onSearchChange={setRawSearchQuery}
          onTogglePin={togglePinConversation}
          connectionState={connectionState}
          reconnectAttempt={reconnectAttempt}
          socketId={socketId}
          onCycleConnectionState={simulateConnectionState}
          onReconnect={triggerReconnect}
        />
      </div>

      {/* Column 3: Active Chat Viewport (flex-1) */}
      <div
        className={`${
          mobileView === 'chat' ? 'flex' : 'hidden md:flex'
        } flex-1 h-full min-w-0`}
      >
        <ChatWindow
          conversation={activeConversation}
          messages={activeMessages}
          currentUser={effectiveCurrentUser}
          usersById={usersById}
          onlineUsers={onlineUsers}
          typingStatus={typingStatus}
          isSimulatingDemo={isSimulatingDemo}
          onTriggerDemoIncoming={triggerDemoIncomingMessage}
          connectionState={connectionState}
          reconnectAttempt={reconnectAttempt}
          socketId={socketId}
          onCycleConnectionState={simulateConnectionState}
          onReconnect={triggerReconnect}
          isSearchOpen={isChatSearchOpen}
          onToggleSearch={() => setIsChatSearchOpen((v) => !v)}
          searchQuery={chatSearchQuery}
          onSearchQueryChange={setChatSearchQuery}
          isInfoDrawerOpen={isInfoDrawerOpen}
          onToggleInfoDrawer={() => setIsInfoDrawerOpen((v) => !v)}
          onOpenTelemetry={() => setIsTelemetryModalOpen(true)}
          onOpenGroupSettings={handleOpenGroupSettingsFromHeader}
          onBackToMobileList={() => setMobileView('list')}
          isLoadingOlder={isLoadingOlder}
          onLoadOlderMessages={loadOlderMessages}
          replyingTo={replyingTo}
          onSetReplyingTo={setReplyingTo}
          onSendMessage={sendMessage}
          onToggleReaction={toggleReaction}
          onUserTyping={() => sendTypingWhisper(effectiveCurrentUser.name)}
          onPreviewImage={(url, title) => setLightboxImage({ url, title })}
        />
      </div>

      {/* Column 4: Collapsible Context/Info Drawer (300px on desktop) */}
      <div className="hidden lg:flex h-full">
        <ContactInfoDrawer
          currentUser={effectiveCurrentUser}
          conversation={activeConversation}
          messages={activeMessages}
          isOpen={isInfoDrawerOpen}
          onClose={() => setIsInfoDrawerOpen(false)}
          onTogglePin={togglePinConversation}
          onToggleArchive={toggleArchiveConversation}
          onPreviewImage={(url, title) => setLightboxImage({ url, title })}
        />
      </div>

      {/* Interactive Group Management & Member Administration Modal (`PUT /api/groups/{id}`) */}
      <GroupSettingsModal
        isOpen={isGroupSettingsOpen}
        onClose={() => setIsGroupSettingsOpen(false)}
        group={activeGroup}
        currentUserId={effectiveCurrentUser.id}
        isLiveSession={isLiveSession}
        isSaving={isSavingGroup}
        errors={groupErrors}
        feedbackMessage={groupFeedback}
        onClearFeedback={() => {
          setGroupErrors({});
          setGroupFeedback(null);
        }}
        onSaveGroupSettings={updateGroupSettingsOptimistic}
        onChangeMemberRole={changeMemberRoleOptimistic}
        onRemoveMember={removeMemberOptimistic}
        onAddMembers={addMembersOptimistic}
        onLeaveOrDeleteGroup={leaveOrDeleteGroupOptimistic}
        isAddMemberOpen={isAddMemberModalOpen}
        onSetAddMemberOpen={setIsAddMemberModalOpen}
      />

      {/* Interactive Profile Settings & Customization Modal (`PUT /api/user/profile`) */}
      <ProfileSettingsModal
        isOpen={isProfileSettingsOpen}
        onClose={() => setIsProfileSettingsOpen(false)}
        userProfile={userProfile}
        isSavingProfile={isSavingProfile}
        isSavingPassword={isSavingPassword}
        fieldErrors={profileFieldErrors}
        saveSuccessMessage={profileSaveSuccess}
        onClearFeedback={() => {
          setProfileFieldErrors({});
          setProfileSaveSuccess(null);
        }}
        simulate422Error={simulateProfile422}
        onToggleSimulate422={setSimulateProfile422}
        onSelectAccentColorRealtime={selectAccentColorRealtime}
        onSaveProfile={saveProfileOptimistic}
        onUpdatePassword={updatePassword}
      />

      {/* Interactive Performance, Redis Cache & SQL N+1 Telemetry HUD Modal */}
      <TelemetryHudModal
        isOpen={isTelemetryModalOpen}
        onClose={() => setIsTelemetryModalOpen(false)}
        stats={telemetryStats}
        logs={eventLogs}
        onToggleEagerLoading={setEagerLoadingEnabled}
        onToggleRedisCache={setRedisCacheEnabled}
        onInvalidateRedisCache={invalidateRedisCache}
        onTriggerDemoIncoming={triggerDemoIncomingMessage}
      />

      {/* Image Attachment Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Image preview: ${lightboxImage.title}`}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-6"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full rounded-2xl bg-app-surface border border-app-border overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-brand-indigo text-white flex items-center justify-between">
              <span className="text-xs font-mono">{lightboxImage.title}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close image preview"
                className="p-1 rounded-lg text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-app-canvas flex items-center justify-center">
              <AuthenticatedImage
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-h-[72vh] w-auto object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
