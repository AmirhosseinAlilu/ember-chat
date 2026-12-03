import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Conversation, User } from '../types/chat';
import type {
  GroupMember,
  GroupMetadata,
  GroupRole,
  GroupSettingsPayload,
  GroupValidationErrors,
} from '../types/group';
import { escapeXml } from '../utils/chatUtils';
import { apiJsonRequest, type ApiErrorPayload } from '../lib/api';
import { extractInitials } from './useUserProfile';

export const GROUP_AVATAR_COLOR_SWATCHES = [
  '#3B82F6', // Cyber Blue
  '#10B981', // Emerald Neon
  '#8B5CF6', // Violet Glow
  '#F59E0B', // Amber Gold
  '#EC4899', // Cyber Pink
];

/**
 * Generates an inline SVG data-URI avatar for a group using initials and a Midnight Slate & Cyber Neon gradient.
 */
export function generateGroupAvatarSvgDataUri(
  title: string,
  colorHex: string
): string {
  const safeInitials = escapeXml(extractInitials(title));
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(colorHex) ? colorHex : '#3B82F6';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="grpGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${safeColor}" />
        <stop offset="100%" stop-color="#090A0F" />
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="34" fill="url(#grpGrad)" />
    <rect x="4" y="4" width="112" height="112" rx="30" fill="none" stroke="${safeColor}" stroke-opacity="0.65" stroke-width="2.5" />
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#F8FAFC" font-family="Inter, sans-serif" font-weight="700" font-size="38">${safeInitials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Pure validation helper for Group Name and Description (`PUT /api/groups/{id}`).
 */
export function validateGroupSettings(
  payload: Pick<GroupSettingsPayload, 'name' | 'description'>
): GroupValidationErrors {
  const errors: GroupValidationErrors = {};
  const trimmedName = payload.name.trim();
  const trimmedDesc = payload.description.trim();

  if (!trimmedName) {
    errors.name = 'Group name is required.';
  } else if (trimmedName.length < 3) {
    errors.name = 'Group name must be at least 3 characters.';
  } else if (trimmedName.length > 70) {
    errors.name = 'Group name cannot exceed 70 characters.';
  }

  if (!trimmedDesc) {
    errors.description = 'Group description is required.';
  } else if (trimmedDesc.length < 6) {
    errors.description = 'Group description must be at least 6 characters.';
  } else if (trimmedDesc.length > 240) {
    errors.description = 'Group description cannot exceed 240 characters.';
  }

  return errors;
}

/**
 * Pure helper to promote or demote a member's role in a group (`admin` <-> `member`).
 */
export function changeMemberRoleInList(
  members: GroupMember[],
  memberId: string,
  newRole: GroupRole
): GroupMember[] {
  return members.map((m) =>
    m.id === memberId ? { ...m, role: newRole } : m
  );
}

/**
 * Pure helper to remove a member from a group participant list.
 */
export function removeMemberFromList(
  members: GroupMember[],
  memberId: string
): GroupMember[] {
  return members.filter((m) => m.id !== memberId);
}

/**
 * Pure helper to filter organization directory candidates who are not already in the group.
 */
export function filterCandidateUsersForGroup(
  candidates: GroupMember[],
  existingMembers: GroupMember[],
  searchQuery: string
): GroupMember[] {
  const existingIds = new Set(existingMembers.map((m) => m.id));
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return candidates.filter((candidate) => {
    if (existingIds.has(candidate.id)) return false;
    if (!normalizedQuery) return true;
    return (
      candidate.name.toLowerCase().includes(normalizedQuery) ||
      (candidate.email ?? '').toLowerCase().includes(normalizedQuery) ||
      candidate.roleTitle.toLowerCase().includes(normalizedQuery) ||
      (candidate.department ?? '').toLowerCase().includes(normalizedQuery)
    );
  });
}

/**
 * Organization Directory Users available in local offline UI preview mode.
 */
export const ORGANIZATION_DIRECTORY_USERS: GroupMember[] = [
  {
    id: 'me',
    name: 'Amirhossein Aliloo',
    email: 'amir@emberchat.dev',
    username: 'amir_arch',
    roleTitle: 'Principal Frontend & Realtime Systems Architect',
    department: 'Platform Core Team',
    avatarUrl: generateGroupAvatarSvgDataUri('Amirhossein Aliloo', '#3B82F6'),
    presence: 'online',
    role: 'admin',
    isCreator: true,
    joinedAtLabel: 'Group Creator',
  },
  {
    id: 'u-sarah',
    name: 'Sarah Jenkins',
    email: 'sarah@emberchat.dev',
    username: 'sarah_jenkins',
    roleTitle: 'Lead Product Designer',
    department: 'Design Systems & UX',
    avatarUrl: generateGroupAvatarSvgDataUri('Sarah Jenkins', '#8B5CF6'),
    presence: 'online',
    role: 'admin',
    joinedAtLabel: 'Nov 2, 2026',
  },
  {
    id: 'u-marcus',
    name: 'Marcus Vance',
    email: 'marcus@emberchat.dev',
    username: 'marcus_backend',
    roleTitle: 'Staff Backend & Laravel Architect',
    department: 'Infrastructure & Core API',
    avatarUrl: generateGroupAvatarSvgDataUri('Marcus Vance', '#3B82F6'),
    presence: 'online',
    role: 'member',
    joinedAtLabel: 'Nov 4, 2026',
  },
  {
    id: 'u-elena',
    name: 'Elena Rostova',
    email: 'elena@emberchat.dev',
    username: 'elena_sre',
    roleTitle: 'Senior DevOps & SRE Engineer',
    department: 'Cloud Operations & SRE',
    avatarUrl: generateGroupAvatarSvgDataUri('Elena Rostova', '#10B981'),
    presence: 'away',
    role: 'member',
    joinedAtLabel: 'Nov 22, 2026',
  },
  {
    id: 'u-david',
    name: 'David Park',
    email: 'david@emberchat.dev',
    username: 'david_pm',
    roleTitle: 'Principal Product Manager',
    department: 'Product Management',
    avatarUrl: generateGroupAvatarSvgDataUri('David Park', '#F59E0B'),
    presence: 'offline',
    role: 'member',
    joinedAtLabel: 'Dec 1, 2026',
  },
  {
    id: 'u-liam',
    name: 'Liam Carter',
    email: 'liam@emberchat.dev',
    username: 'liam_sec',
    roleTitle: 'Senior Cloud Security & AppSec Engineer',
    department: 'Information Security',
    avatarUrl: generateGroupAvatarSvgDataUri('Liam Carter', '#3B82F6'),
    presence: 'online',
    role: 'member',
    joinedAtLabel: 'Org Member',
  },
  {
    id: 'u-priya',
    name: 'Priya Nair',
    email: 'priya@emberchat.dev',
    username: 'priya_qa',
    roleTitle: 'QA Lead & Playwright Automation',
    department: 'Quality Engineering',
    avatarUrl: generateGroupAvatarSvgDataUri('Priya Nair', '#10B981'),
    presence: 'online',
    role: 'member',
    joinedAtLabel: 'Org Member',
  },
  {
    id: 'u-noah',
    name: 'Noah Bennett',
    email: 'noah@emberchat.dev',
    username: 'noah_dba',
    roleTitle: 'Database & Redis Cluster Architect',
    department: 'Data Infrastructure',
    avatarUrl: generateGroupAvatarSvgDataUri('Noah Bennett', '#8B5CF6'),
    presence: 'away',
    role: 'member',
    joinedAtLabel: 'Org Member',
  },
  {
    id: 'u-claire',
    name: 'Claire Moreau',
    email: 'claire@emberchat.dev',
    username: 'claire_fe',
    roleTitle: 'Senior React & Design Systems Engineer',
    department: 'Frontend Engineering',
    avatarUrl: generateGroupAvatarSvgDataUri('Claire Moreau', '#F59E0B'),
    presence: 'online',
    role: 'member',
    joinedAtLabel: 'Org Member',
  },
];

function buildInitialGroupMap(
  conversations: Conversation[]
): Record<string, GroupMetadata> {
  const map: Record<string, GroupMetadata> = {};

  for (const conv of conversations) {
    if (conv.type !== 'group') continue;
    const isArch = conv.id === 'conv-architecture-group';
    const members: GroupMember[] = conv.participants.map((p) => {
      const dirEntry = ORGANIZATION_DIRECTORY_USERS.find((d) => d.id === p.id);
      return {
        id: p.id,
        name: p.name,
        email: dirEntry?.email,
        username: p.username,
        roleTitle: p.roleTitle,
        department: p.department,
        avatarUrl: p.avatarUrl,
        presence: p.presence,
        role: p.id === 'me' || p.id === 'u-sarah' ? 'admin' : 'member',
        isCreator: p.id === 'me',
        joinedAtLabel: dirEntry?.joinedAtLabel ?? 'Oct 30, 2026',
      };
    });

    map[conv.id] = {
      groupId: conv.id,
      name: conv.title,
      description:
        conv.subtitle ||
        (isArch
          ? 'Coordinating Laravel Reverb WebSocket architecture, Eloquent Eager Loading optimizations, and distributed Redis caching.'
          : 'Aligning the Midnight Slate & Cyber Neon design system, Tailwind v4 utilities, and WCAG AAA accessibility.'),
      avatarUrl: conv.avatarUrl,
      avatarColorHex: isArch ? '#3B82F6' : '#8B5CF6',
      createdAtLabel: 'Oct 6, 2026',
      members,
    };
  }

  return map;
}

export interface UseGroupManagementOptions {
  conversations: Conversation[];
  isLiveSession?: boolean;
  onSyncConversationGroup: (
    groupId: string,
    updater: (conv: Conversation) => Conversation
  ) => void;
  onRemoveConversationGroup: (groupId: string) => void;
}

export function useGroupManagement({
  conversations,
  isLiveSession = false,
  onSyncConversationGroup,
  onRemoveConversationGroup,
}: UseGroupManagementOptions) {
  const [groupsById, setGroupsById] = useState<Record<string, GroupMetadata>>(
    () => buildInitialGroupMap(conversations)
  );
  const [isGroupSettingsOpen, setIsGroupSettingsOpen] =
    useState<boolean>(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] =
    useState<boolean>(false);
  const [targetGroupId, setTargetGroupId] = useState<string>(
    'conv-architecture-group'
  );
  const [isSavingGroup, setIsSavingGroup] = useState<boolean>(false);
  const [groupErrors, setGroupErrors] = useState<GroupValidationErrors>({});
  const [groupFeedback, setGroupFeedback] = useState<string | null>(null);

  useEffect(() => {
    const incoming = buildInitialGroupMap(conversations);
    setGroupsById((prev) => ({ ...incoming, ...prev }));
  }, [conversations]);

  const activeGroup: GroupMetadata = useMemo(() => {
    return (
      groupsById[targetGroupId] ??
      Object.values(groupsById)[0] ?? {
        groupId: targetGroupId,
        name: 'Team Channel',
        description: 'Channel settings and member permissions',
        avatarUrl: generateGroupAvatarSvgDataUri('Team Channel', '#3B82F6'),
        avatarColorHex: '#3B82F6',
        createdAtLabel: 'Today',
        members: [],
      }
    );
  }, [groupsById, targetGroupId]);

  const openGroupSettings = useCallback(
    (groupId?: string) => {
      const resolvedId = groupId || targetGroupId;
      if (resolvedId) {
        setTargetGroupId(resolvedId);
      }
      setGroupErrors({});
      setGroupFeedback(null);
      setIsGroupSettingsOpen(true);

      if (isLiveSession && resolvedId) {
        void apiJsonRequest<{ data?: GroupMetadata }>(
          `/api/groups/${encodeURIComponent(resolvedId)}`
        ).then((res) => {
          if (res.ok && res.data?.data) {
            const serverGroup = res.data.data;
            setGroupsById((prev) => ({
              ...prev,
              [serverGroup.groupId]: serverGroup,
            }));
          }
        });
      }
    },
    [isLiveSession, targetGroupId]
  );

  const mapGroupMemberToChatUser = (m: GroupMember): User => ({
    id: m.id,
    name: m.name,
    username: m.username,
    roleTitle: m.roleTitle,
    bio: m.roleTitle,
    avatarUrl: m.avatarUrl,
    avatarColor: '#3B82F6',
    presence: m.presence,
    lastSeenLabel: m.presence === 'online' ? 'Online' : 'Last seen recently',
    department: m.department,
  });

  /**
   * Optimistically updates Group Name, Description, and Color (`PUT /api/groups/{id}`).
   */
  const updateGroupSettingsOptimistic = useCallback(
    async (payload: GroupSettingsPayload): Promise<boolean> => {
      setGroupErrors({});
      setGroupFeedback(null);

      const validationErrors = validateGroupSettings({
        name: payload.name,
        description: payload.description,
      });

      if (Object.keys(validationErrors).length > 0) {
        setGroupErrors(validationErrors);
        return false;
      }

      const trimmedName = payload.name.trim();
      const trimmedDesc = payload.description.trim();
      const previousGroup = groupsById[payload.groupId];

      setGroupsById((prev) => {
        const existing = prev[payload.groupId];
        if (!existing) return prev;
        return {
          ...prev,
          [payload.groupId]: {
            ...existing,
            name: trimmedName,
            description: trimmedDesc,
            avatarUrl: payload.avatarUrl,
            avatarColorHex: payload.avatarColorHex,
          },
        };
      });

      onSyncConversationGroup(payload.groupId, (conv) => ({
        ...conv,
        title: trimmedName,
        subtitle: trimmedDesc,
        avatarUrl: payload.avatarUrl,
      }));

      setIsSavingGroup(true);

      if (!isLiveSession) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        setIsSavingGroup(false);
        setGroupFeedback('Group settings saved in local UI preview mode.');
        return true;
      }

      const res = await apiJsonRequest<
        { data?: GroupMetadata } & ApiErrorPayload
      >(`/api/groups/${encodeURIComponent(payload.groupId)}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: trimmedName,
          description: trimmedDesc,
          avatarColorHex: payload.avatarColorHex,
        }),
      });
      setIsSavingGroup(false);

      if (!res.ok || !res.data?.data) {
        if (previousGroup) {
          setGroupsById((prev) => ({
            ...prev,
            [payload.groupId]: previousGroup,
          }));
          onSyncConversationGroup(payload.groupId, (conv) => ({
            ...conv,
            title: previousGroup.name,
            subtitle: previousGroup.description,
            avatarUrl: previousGroup.avatarUrl,
          }));
        }
        const mappedErrors: GroupValidationErrors = {};
        if (res.data?.errors) {
          for (const [k, msgs] of Object.entries(res.data.errors)) {
            if (Array.isArray(msgs) && msgs.length > 0) {
              mappedErrors[k] = msgs[0];
            }
          }
        }
        if (Object.keys(mappedErrors).length === 0) {
          mappedErrors.name =
            res.data?.message || 'Permission denied or validation error.';
        }
        setGroupErrors(mappedErrors);
        return false;
      }

      const updatedGroup = res.data.data;
      setGroupsById((prev) => ({
        ...prev,
        [updatedGroup.groupId]: updatedGroup,
      }));
      setGroupFeedback(
        'Group settings saved and synced via PUT /api/groups.'
      );
      return true;
    },
    [groupsById, isLiveSession, onSyncConversationGroup]
  );

  /**
   * Promotes or demotes a participant (`PATCH /api/groups/{id}/members/{memberId}`).
   */
  const changeMemberRoleOptimistic = useCallback(
    async (groupId: string, memberId: string, newRole: GroupRole) => {
      const previous = groupsById[groupId];
      setGroupErrors({});

      setGroupsById((prev) => {
        const existing = prev[groupId];
        if (!existing) return prev;
        return {
          ...prev,
          [groupId]: {
            ...existing,
            members: changeMemberRoleInList(
              existing.members,
              memberId,
              newRole
            ),
          },
        };
      });

      if (isLiveSession) {
        const res = await apiJsonRequest<
          { data?: GroupMetadata } & ApiErrorPayload
        >(
          `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ newRole }),
          }
        );

        if (!res.ok || !res.data?.data) {
          if (previous) {
            setGroupsById((prev) => ({ ...prev, [groupId]: previous }));
          }
          setGroupErrors({
            general: res.data?.message || 'Unable to change member role.',
          });
          return;
        }
        const serverGroup = res.data.data;
        setGroupsById((prev) => ({
          ...prev,
          [serverGroup.groupId]: serverGroup,
        }));
      }

      const targetMember = activeGroup.members.find((m) => m.id === memberId);
      const roleLabel = newRole === 'admin' ? 'Admin' : 'Member';
      setGroupFeedback(
        `Updated "${targetMember?.name ?? 'User'}" role to ${roleLabel}.`
      );
    },
    [activeGroup.members, groupsById, isLiveSession]
  );

  /**
   * Removes a member from the group (`DELETE /api/groups/{id}/members/{memberId}`).
   */
  const removeMemberOptimistic = useCallback(
    async (groupId: string, memberId: string) => {
      const previous = groupsById[groupId];
      const removedMember = activeGroup.members.find((m) => m.id === memberId);
      setGroupErrors({});

      setGroupsById((prev) => {
        const existing = prev[groupId];
        if (!existing) return prev;
        const nextMembers = removeMemberFromList(existing.members, memberId);
        onSyncConversationGroup(groupId, (conv) => ({
          ...conv,
          participants: nextMembers.map(mapGroupMemberToChatUser),
        }));
        return {
          ...prev,
          [groupId]: {
            ...existing,
            members: nextMembers,
          },
        };
      });

      if (isLiveSession) {
        const res = await apiJsonRequest<
          { data?: GroupMetadata } & ApiErrorPayload
        >(
          `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}`,
          { method: 'DELETE' }
        );
        if (!res.ok || !res.data?.data) {
          if (previous) {
            setGroupsById((prev) => ({ ...prev, [groupId]: previous }));
            onSyncConversationGroup(groupId, (conv) => ({
              ...conv,
              participants: previous.members.map(mapGroupMemberToChatUser),
            }));
          }
          setGroupErrors({
            general: res.data?.message || 'Unable to remove member.',
          });
          return;
        }
        const serverGroup = res.data.data;
        setGroupsById((prev) => ({
          ...prev,
          [serverGroup.groupId]: serverGroup,
        }));
      }

      setGroupFeedback(
        `Removed "${removedMember?.name ?? 'User'}" from the group.`
      );
    },
    [activeGroup.members, groupsById, isLiveSession, onSyncConversationGroup]
  );

  /**
   * Adds selected users to the group (`POST /api/groups/{id}/members`).
   */
  const addMembersOptimistic = useCallback(
    async (groupId: string, userIds: string[]) => {
      if (userIds.length === 0) return;
      setGroupErrors({});

      if (isLiveSession) {
        const res = await apiJsonRequest<
          { data?: GroupMetadata } & ApiErrorPayload
        >(`/api/groups/${encodeURIComponent(groupId)}/members`, {
          method: 'POST',
          body: JSON.stringify({ userIds }),
        });

        if (!res.ok || !res.data?.data) {
          setGroupErrors({
            general: res.data?.message || 'Unable to add selected members.',
          });
          return;
        }

        const serverGroup = res.data.data;
        setGroupsById((prev) => ({
          ...prev,
          [serverGroup.groupId]: serverGroup,
        }));
        onSyncConversationGroup(groupId, (conv) => ({
          ...conv,
          participants: serverGroup.members.map(mapGroupMemberToChatUser),
        }));
        setIsAddMemberModalOpen(false);
        setGroupFeedback(`Added ${userIds.length} member(s) to the group.`);
        return;
      }

      const newUsers = ORGANIZATION_DIRECTORY_USERS.filter((u) =>
        userIds.includes(u.id)
      ).map((u) => ({
        ...u,
        role: 'member' as GroupRole,
        joinedAtLabel: 'Just now',
      }));

      setGroupsById((prev) => {
        const existing = prev[groupId];
        if (!existing) return prev;
        const existingIds = new Set(existing.members.map((m) => m.id));
        const filteredNew = newUsers.filter((u) => !existingIds.has(u.id));
        const nextMembers = [...existing.members, ...filteredNew];

        onSyncConversationGroup(groupId, (conv) => ({
          ...conv,
          participants: nextMembers.map(mapGroupMemberToChatUser),
        }));

        return {
          ...prev,
          [groupId]: {
            ...existing,
            members: nextMembers,
          },
        };
      });

      const countLabel = `${newUsers.length} new ${
        newUsers.length === 1 ? 'member' : 'members'
      }`;
      setIsAddMemberModalOpen(false);
      setGroupFeedback(`Added ${countLabel} to the group (preview mode).`);
    },
    [isLiveSession, onSyncConversationGroup]
  );

  /**
   * Leaves or deletes a group (`DELETE /api/groups/{id}/leave` or `DELETE /api/groups/{id}`).
   */
  const leaveOrDeleteGroupOptimistic = useCallback(
    async (groupId: string, action: 'leave' | 'delete' = 'leave') => {
      if (isLiveSession) {
        const endpoint =
          action === 'delete'
            ? `/api/groups/${encodeURIComponent(groupId)}`
            : `/api/groups/${encodeURIComponent(groupId)}/leave`;
        const res = await apiJsonRequest<ApiErrorPayload>(endpoint, {
          method: 'DELETE',
        });
        if (!res.ok) {
          setGroupErrors({
            general:
              res.data?.message ||
              (action === 'delete'
                ? 'Unable to delete group.'
                : 'Unable to leave group.'),
          });
          return;
        }
      }
      setIsGroupSettingsOpen(false);
      onRemoveConversationGroup(groupId);
    },
    [isLiveSession, onRemoveConversationGroup]
  );

  return {
    groupsById,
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
  };
}
