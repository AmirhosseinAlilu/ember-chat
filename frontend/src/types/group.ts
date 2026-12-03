import type { PresenceStatus } from './chat';

export type GroupRole = 'admin' | 'member';

export interface GroupMember {
  id: string;
  name: string;
  email?: string;
  username: string;
  roleTitle: string;
  department?: string;
  avatarUrl: string;
  presence: PresenceStatus;
  role: GroupRole;
  isCreator?: boolean;
  joinedAtLabel: string;
}

export interface GroupMetadata {
  groupId: string;
  name: string;
  description: string;
  avatarUrl: string;
  avatarColorHex: string;
  createdAtLabel: string;
  members: GroupMember[];
}

export interface GroupSettingsPayload {
  groupId: string;
  name: string;
  description: string;
  avatarUrl: string;
  avatarColorHex: string;
}

export interface GroupRoleUpdatePayload {
  groupId: string;
  memberId: string;
  newRole: GroupRole;
}

export interface GroupAddMembersPayload {
  groupId: string;
  userIds: string[];
}

export type GroupValidationErrors = Record<string, string>;
