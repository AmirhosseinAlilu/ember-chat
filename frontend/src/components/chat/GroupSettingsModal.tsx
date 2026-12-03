import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Crown,
  Loader2,
  LogOut,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  GroupMetadata,
  GroupRole,
  GroupSettingsPayload,
  GroupValidationErrors,
} from '../../types/group';
import {
  generateGroupAvatarSvgDataUri,
  GROUP_AVATAR_COLOR_SWATCHES,
} from '../../hooks/useGroupManagement';
import { AddMemberModal } from './AddMemberModal';

export interface GroupSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: GroupMetadata;
  currentUserId: string;
  isLiveSession?: boolean;
  isSaving: boolean;
  errors: GroupValidationErrors;
  feedbackMessage: string | null;
  onClearFeedback: () => void;
  onSaveGroupSettings: (payload: GroupSettingsPayload) => Promise<boolean>;
  onChangeMemberRole: (
    groupId: string,
    memberId: string,
    newRole: GroupRole
  ) => void;
  onRemoveMember: (groupId: string, memberId: string) => void;
  onAddMembers: (groupId: string, userIds: string[]) => void;
  onLeaveOrDeleteGroup: (groupId: string, action: 'leave' | 'delete') => void;
  isAddMemberOpen: boolean;
  onSetAddMemberOpen: (open: boolean) => void;
}

export const GroupSettingsModal: React.FC<GroupSettingsModalProps> = ({
  isOpen,
  onClose,
  group,
  currentUserId,
  isLiveSession = false,
  isSaving,
  errors,
  feedbackMessage,
  onClearFeedback,
  onSaveGroupSettings,
  onChangeMemberRole,
  onRemoveMember,
  onAddMembers,
  onLeaveOrDeleteGroup,
  isAddMemberOpen,
  onSetAddMemberOpen,
}) => {
  const [name, setName] = useState<string>(group.name);
  const [description, setDescription] = useState<string>(group.description);
  const [avatarColorHex, setAvatarColorHex] = useState<string>(
    group.avatarColorHex || '#3B82F6'
  );
  // Role simulator toggle so reviewers can inspect both Admin and Regular Member permissions
  const [simulateRegularMemberView, setSimulateRegularMemberView] =
    useState<boolean>(false);
  // Inline confirmation state for member removal (`memberId | null`)
  const [confirmRemoveMemberId, setConfirmRemoveMemberId] = useState<
    string | null
  >(null);
  // Inline confirmation state for Group Danger Zone (`'leave' | 'delete' | null`)
  const [confirmDangerAction, setConfirmDangerAction] = useState<
    'leave' | 'delete' | null
  >(null);

  useEffect(() => {
    if (isOpen) {
      setName(group.name);
      setDescription(group.description);
      setAvatarColorHex(group.avatarColorHex || '#3B82F6');
      setConfirmRemoveMemberId(null);
      setConfirmDangerAction(null);
    }
  }, [isOpen, group]);

  if (!isOpen) return null;

  const currentMemberRecord = group.members.find(
    (m) => m.id === currentUserId || m.id === 'me'
  );
  const canSimulateRoles =
    typeof import.meta !== 'undefined' &&
    (import.meta.env?.DEV === true ||
      import.meta.env?.VITE_ENABLE_DEMO_MODE === 'true');
  const isCurrentUserAdmin =
    !simulateRegularMemberView && currentMemberRecord?.role === 'admin';

  const liveGroupAvatarUri = generateGroupAvatarSvgDataUri(
    name || group.name,
    avatarColorHex
  );

  const adminCount = group.members.filter((m) => m.role === 'admin').length;

  const handleCycleAvatarColor = () => {
    const idx = GROUP_AVATAR_COLOR_SWATCHES.indexOf(avatarColorHex);
    const nextHex =
      GROUP_AVATAR_COLOR_SWATCHES[
        (idx + 1) % GROUP_AVATAR_COLOR_SWATCHES.length
      ];
    setAvatarColorHex(nextHex);
    onClearFeedback();
  };

  const handleSubmitSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveGroupSettings({
      groupId: group.groupId,
      name,
      description,
      avatarUrl: liveGroupAvatarUri,
      avatarColorHex,
    });
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Group management and member permissions"
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        onClick={onClose}
      >
        <div
          dir="ltr"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-3xl rounded-2xl bg-[#12141C] text-[#F8FAFC] border border-[#1E293B] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Modal Top Header */}
          <div className="px-5 py-4 bg-[#090A0F] border-b border-[#1E293B] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-[#3B82F6] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-white truncate">
                    Channel Settings &amp; Member Administration
                  </h2>
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-[#3B82F6]/20 text-[#3B82F6] text-[10px] font-mono shrink-0">
                    PUT /api/groups/{group.groupId}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-0.5 truncate">
                  Manage RBAC roles (Admin / Member), invite or remove participants, and edit channel identity
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Role Simulator Switch (Dev / Explicit Demo Mode Only) */}
              {canSimulateRoles && (
                <button
                  type="button"
                  onClick={() => setSimulateRegularMemberView((v) => !v)}
                  data-testid="toggle-role-view-btn"
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isCurrentUserAdmin
                      ? 'bg-[#3B82F6]/20 border-[#3B82F6]/40 text-[#3B82F6]'
                      : 'bg-[#1E293B] border-[#1E293B] text-[#94A3B8]'
                  }`}
                  title="Preview permissions as Admin or Regular Member"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>
                    Viewing as: {isCurrentUserAdmin ? 'Admin' : 'Member'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close group settings modal"
                className="p-2 rounded-xl bg-[#12141C] text-[#94A3B8] hover:text-white border border-[#1E293B] hover:border-[#3B82F6] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="p-5 overflow-y-auto space-y-6 flex-1">
            {/* Feedback Banner */}
            {feedbackMessage && (
              <div
                role="status"
                data-testid="group-feedback-banner"
                className="p-3.5 rounded-xl bg-[#06281E] border border-[#10B981] text-[#A7F3D0] text-xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>{feedbackMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={onClearFeedback}
                  className="text-[11px] text-[#10B981] hover:underline cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {errors.general && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#2D0A10] border border-[#EF4444] text-[#FECDD3] text-xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0" />
                  <span>{errors.general}</span>
                </div>
                <button
                  type="button"
                  onClick={onClearFeedback}
                  className="text-[11px] text-[#FECDD3] hover:underline cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* 1. Group Identity Header & Editable Form */}
            <form
              onSubmit={handleSubmitSettings}
              className="p-4 rounded-2xl bg-[#090A0F] border border-[#1E293B] space-y-4"
              noValidate
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-[#1E293B]">
                <div className="flex items-center gap-3.5">
                  {/* Editable Group Avatar with Upload/Change Icon Overlay */}
                  <button
                    type="button"
                    onClick={handleCycleAvatarColor}
                    aria-label="Cycle group avatar color"
                    title="Click to cycle group avatar accent color"
                    className="relative group w-16 h-16 rounded-2xl overflow-hidden shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <img
                      src={liveGroupAvatarUri}
                      alt={name || group.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-semibold gap-0.5">
                      <Camera className="w-4 h-4 text-[#3B82F6]" />
                      <span>Change</span>
                    </span>
                  </button>

                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {name || group.name}
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      {group.members.length} total {group.members.length === 1 ? 'member' : 'members'} ·{' '}
                      {adminCount} {adminCount === 1 ? 'admin' : 'admins'} · Created{' '}
                      {group.createdAtLabel}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2">
                      {GROUP_AVATAR_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            setAvatarColorHex(hex);
                            onClearFeedback();
                          }}
                          aria-label={`Select group avatar color ${hex}`}
                          className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                            avatarColorHex === hex
                              ? 'scale-125 ring-2 ring-white'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving || !isCurrentUserAdmin}
                  data-testid="save-group-settings-btn"
                  className="px-4 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-[#3B82F6]/25 flex items-center gap-2 transition-all cursor-pointer shrink-0"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>

              {/* Editable Group Name & Description Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="group-name-input"
                    className="block text-xs font-semibold text-white mb-1.5"
                  >
                    Channel Name <span className="text-[#3B82F6]">*</span>
                  </label>
                  <input
                    id="group-name-input"
                    type="text"
                    disabled={!isCurrentUserAdmin}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      onClearFeedback();
                    }}
                    placeholder="Enter channel name..."
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#12141C] text-white border focus:outline-none focus:ring-2 transition-all ${
                      errors.name
                        ? 'border-[#EF4444] focus:ring-[#EF4444]'
                        : 'border-[#1E293B] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                    }`}
                  />
                  {errors.name && (
                    <p className="text-[11px] text-[#EF4444] mt-1">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="group-description-input"
                    className="block text-xs font-semibold text-white mb-1.5"
                  >
                    Description <span className="text-[#3B82F6]">*</span>
                  </label>
                  <input
                    id="group-description-input"
                    type="text"
                    disabled={!isCurrentUserAdmin}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      onClearFeedback();
                    }}
                    placeholder="Channel purpose and guidelines..."
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#12141C] text-white border focus:outline-none focus:ring-2 transition-all ${
                      errors.description
                        ? 'border-[#EF4444] focus:ring-[#EF4444]'
                        : 'border-[#1E293B] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                    }`}
                  />
                  {errors.description && (
                    <p className="text-[11px] text-[#EF4444] mt-1">
                      {errors.description}
                    </p>
                  )}
                </div>
              </div>
            </form>

            {/* 2. Interactive Member List & Role Management */}
            <div className="p-4 rounded-2xl bg-[#090A0F] border border-[#1E293B] space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-xs font-bold text-white flex items-center gap-2">
                    <span>Channel Members &amp; Role Permissions</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#1E293B] text-[#94A3B8] text-[11px] tabular-nums">
                      {group.members.length} {group.members.length === 1 ? 'member' : 'members'}
                    </span>
                  </h3>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    Promote to Admin, demote to Member, or revoke Presence channel access
                  </p>
                </div>

                {/* Add Member Trigger Button */}
                {isCurrentUserAdmin && (
                  <button
                    type="button"
                    onClick={() => onSetAddMemberOpen(true)}
                    data-testid="open-add-member-modal-btn"
                    className="px-3.5 py-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-bold shadow-md shadow-[#3B82F6]/25 flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add Member</span>
                  </button>
                )}
              </div>

              {/* Scrollable Member List */}
              <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
                {group.members.map((member) => {
                  const isSelf =
                    member.id === currentUserId || member.id === 'me';
                  const isAdmin = member.role === 'admin';
                  const isConfirmingRemoval =
                    confirmRemoveMemberId === member.id;

                  return (
                    <div
                      key={member.id}
                      data-testid={`group-member-row-${member.id}`}
                      className="p-3 rounded-xl bg-[#12141C] border border-[#1E293B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors hover:border-[#3B82F6]/30"
                    >
                      {/* Avatar, Name, Email & Role Badge */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={member.avatarUrl}
                            alt={member.name}
                            className="w-10 h-10 rounded-full object-cover ring-1 ring-[#1E293B]"
                          />
                          {member.presence === 'online' && (
                            <span
                              title="Online"
                              className="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full bg-[#10B981] border-2 border-[#12141C]"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-white truncate">
                              {member.name} {isSelf ? '(You)' : ''}
                            </span>

                            {/* Dynamic Role Badge */}
                            {isAdmin ? (
                              <span
                                data-testid={`role-badge-${member.id}`}
                                className="px-2 py-0.5 rounded-md bg-[#3B82F6]/20 text-[#3B82F6] border border-[#3B82F6]/30 text-[10px] font-bold inline-flex items-center gap-1"
                              >
                                <Crown className="w-3 h-3" />
                                <span>Admin</span>
                              </span>
                            ) : (
                              <span
                                data-testid={`role-badge-${member.id}`}
                                className="px-2 py-0.5 rounded-md bg-[#1E293B] text-[#94A3B8] text-[10px] font-medium"
                              >
                                Member
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-[#94A3B8] mt-0.5">
                            <span className="font-mono truncate">
                              {member.email}
                            </span>
                            <span>·</span>
                            <span className="truncate">{member.roleTitle}</span>
                          </div>
                        </div>
                      </div>

                      {/* Admin Controls Menu (Visible only if current user is admin and row is not self) */}
                      {isCurrentUserAdmin && !isSelf && (
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {isConfirmingRemoval ? (
                            <div className="flex items-center gap-1.5 bg-[#2D0A10] border border-[#EF4444]/60 px-2.5 py-1 rounded-xl">
                              <span className="text-[11px] text-[#FECDD3] font-medium">
                                Remove member?
                              </span>
                              <button
                                type="button"
                                data-testid={`confirm-remove-member-${member.id}`}
                                onClick={() => {
                                  onRemoveMember(group.groupId, member.id);
                                  setConfirmRemoveMemberId(null);
                                }}
                                className="px-2 py-1 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-[10px] font-bold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveMemberId(null)}
                                className="px-2 py-1 rounded-lg bg-[#12141C] text-[#94A3B8] hover:text-white text-[10px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              {/* Promote to Admin / Demote to Member Button */}
                              <button
                                type="button"
                                data-testid={`toggle-role-member-${member.id}`}
                                onClick={() =>
                                  onChangeMemberRole(
                                    group.groupId,
                                    member.id,
                                    isAdmin ? 'member' : 'admin'
                                  )
                                }
                                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                                  isAdmin
                                    ? 'bg-[#1E293B] hover:bg-[#334155] text-[#94A3B8] hover:text-white border-[#1E293B]'
                                    : 'bg-[#3B82F6]/15 hover:bg-[#3B82F6] text-[#3B82F6] hover:text-white border-[#3B82F6]/35'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                                <span>
                                  {isAdmin ? 'Demote' : 'Make Admin'}
                                </span>
                              </button>

                              {/* Remove from Group Button (#EF4444 Rose Red) */}
                              <button
                                type="button"
                                data-testid={`remove-member-btn-${member.id}`}
                                onClick={() =>
                                  setConfirmRemoveMemberId(member.id)
                                }
                                className="px-2.5 py-1.5 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444] text-[#EF4444] hover:text-white border border-[#EF4444]/35 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Group Danger Zone (#EF4444 Rose Red) */}
            <div className="p-4 rounded-2xl bg-[#1A0B0E] border border-[#EF4444]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">
                    Danger Zone
                  </h4>
                  <p className="text-[11px] text-[#FECDD3]/80 mt-0.5">
                    {isCurrentUserAdmin
                      ? 'Leave this channel or permanently delete it along with its message history for all participants.'
                      : 'Leaving this channel will revoke your access to future messages and Reverb Presence events.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {confirmDangerAction ? (
                  <div className="flex items-center gap-2 bg-[#090A0F] border border-[#EF4444] px-3 py-1.5 rounded-xl">
                    <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
                    <span className="text-xs text-white font-semibold">
                      {confirmDangerAction === 'delete'
                        ? 'Delete entire channel?'
                        : 'Leave this channel?'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onLeaveOrDeleteGroup(
                          group.groupId,
                          confirmDangerAction
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDangerAction(null)}
                      className="px-2.5 py-1 rounded-lg bg-[#1E293B] text-[#94A3B8] hover:text-white text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmDangerAction('leave')}
                      className="px-3.5 py-2 rounded-xl bg-[#EF4444]/20 hover:bg-[#EF4444] text-[#EF4444] hover:text-white border border-[#EF4444]/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Leave Channel</span>
                    </button>

                    {isCurrentUserAdmin && (
                      <button
                        type="button"
                        onClick={() => setConfirmDangerAction('delete')}
                        className="px-3.5 py-2 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold shadow-md shadow-[#EF4444]/25 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Channel</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add New Members Sub-Modal */}
      <AddMemberModal
        isOpen={isAddMemberOpen}
        onClose={() => onSetAddMemberOpen(false)}
        groupName={name || group.name}
        existingMembers={group.members}
        isLiveSession={isLiveSession}
        onAddSelectedMembers={(userIds) => onAddMembers(group.groupId, userIds)}
      />
    </>
  );
};
