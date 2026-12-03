import React, { useEffect, useMemo, useState } from 'react';
import { Check, Search, UserPlus, Users, X } from 'lucide-react';
import type { GroupMember } from '../../types/group';
import type { User } from '../../types/chat';
import { apiJsonRequest } from '../../lib/api';
import {
  filterCandidateUsersForGroup,
  ORGANIZATION_DIRECTORY_USERS,
} from '../../hooks/useGroupManagement';

export interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupName: string;
  existingMembers: GroupMember[];
  isLiveSession?: boolean;
  onAddSelectedMembers: (userIds: string[]) => void;
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  isOpen,
  onClose,
  groupName,
  existingMembers,
  isLiveSession = false,
  onAddSelectedMembers,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [liveCandidates, setLiveCandidates] = useState<GroupMember[]>([]);

  useEffect(() => {
    if (!isOpen || !isLiveSession) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      const q = searchQuery.trim()
        ? `?q=${encodeURIComponent(searchQuery.trim())}`
        : '';
      void apiJsonRequest<{ data?: User[] }>(`/api/users${q}`).then((res) => {
        if (cancelled || !res.ok || !Array.isArray(res.data?.data)) {
          return;
        }
        setLiveCandidates(
          res.data.data.map((u) => ({
            id: u.id,
            name: u.name,
            username: u.username,
            roleTitle: u.roleTitle,
            department: u.department,
            avatarUrl: u.avatarUrl,
            presence: u.presence,
            role: 'member',
            joinedAtLabel: 'Org Member',
          }))
        );
      });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, isLiveSession, searchQuery]);

  const candidateUsers = useMemo(
    () =>
      filterCandidateUsersForGroup(
        isLiveSession ? liveCandidates : ORGANIZATION_DIRECTORY_USERS,
        existingMembers,
        searchQuery
      ),
    [isLiveSession, liveCandidates, existingMembers, searchQuery]
  );

  if (!isOpen) return null;

  const toggleSelectUser = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleConfirmAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    onAddSelectedMembers(selectedIds);
    setSelectedIds([]);
    setSearchQuery('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add new members to channel"
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        dir="ltr"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#12141C] text-[#F8FAFC] border border-[#1E293B] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 bg-[#090A0F] border-b border-[#1E293B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#3B82F6] text-white flex items-center justify-center shadow-md shadow-[#3B82F6]/30">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Add New Members
              </h3>
              <p className="text-[11px] text-[#94A3B8] truncate max-w-[260px]">
                {groupName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close add members modal"
            className="p-1.5 rounded-xl bg-[#12141C] text-[#94A3B8] hover:text-white border border-[#1E293B] hover:border-[#3B82F6] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmAdd} className="flex flex-col flex-1 overflow-hidden">
          {/* Search Input & Selected Counter Bar */}
          <div className="p-4 border-b border-[#1E293B] space-y-3 bg-[#12141C]">
            <div className="relative">
              <Search className="w-4 h-4 text-[#94A3B8] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search organization directory by name, role, or email..."
                aria-label="Search users to add to group"
                autoFocus
                className="w-full ps-10 pe-8 py-2.5 text-xs rounded-xl bg-[#090A0F] text-white placeholder:text-[#64748B] border border-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:border-[#3B82F6] transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94A3B8] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>
                  {candidateUsers.length} eligible {candidateUsers.length === 1 ? 'member' : 'members'} in directory
                </span>
              </span>

              {/* Selected Users Counter Badge */}
              <span
                data-testid="selected-candidates-badge"
                className="px-2.5 py-0.5 rounded-full bg-[#3B82F6]/20 text-[#3B82F6] border border-[#3B82F6]/35 font-bold text-[11px] tabular-nums"
              >
                {selectedIds.length} selected
              </span>
            </div>
          </div>

          {/* Scrollable Candidate User List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {candidateUsers.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <p className="text-xs font-semibold text-white">
                  No matching candidates found
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  All matching directory members are already in this group or try a different search term.
                </p>
              </div>
            ) : (
              candidateUsers.map((candidate) => {
                const isSelected = selectedIds.includes(candidate.id);
                return (
                  <div
                    key={candidate.id}
                    role="checkbox"
                    aria-checked={isSelected}
                    tabIndex={0}
                    data-testid={`candidate-user-${candidate.id}`}
                    onClick={() => toggleSelectUser(candidate.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleSelectUser(candidate.id);
                      }
                    }}
                    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6] shadow-sm'
                        : 'bg-[#090A0F] border-[#1E293B] hover:border-[#3B82F6]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={candidate.avatarUrl}
                          alt={candidate.name}
                          className="w-10 h-10 rounded-full object-cover ring-1 ring-[#1E293B]"
                        />
                        {candidate.presence === 'online' && (
                          <span className="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full bg-[#10B981] border-2 border-[#090A0F]" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {candidate.name}
                          </span>
                          {candidate.department && (
                            <span className="px-1.5 py-0.5 rounded bg-[#1E293B] text-[#94A3B8] text-[10px]">
                              {candidate.department}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-[#94A3B8] truncate mt-0.5">
                          {candidate.email}
                        </p>
                      </div>
                    </div>

                    {/* Checkbox Indicator */}
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                        isSelected
                          ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                          : 'bg-[#12141C] border-[#1E293B] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Modal Footer with Prominent #3B82F6 Submit Button */}
          <div className="px-5 py-3.5 bg-[#090A0F] border-t border-[#1E293B] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#12141C] hover:bg-[#1E293B] text-[#94A3B8] hover:text-white border border-[#1E293B] text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={selectedIds.length === 0}
              data-testid="confirm-add-members-btn"
              className="px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-45 text-white text-xs font-bold shadow-lg shadow-[#3B82F6]/30 flex items-center gap-2 transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                Add Selected ({selectedIds.length})
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
