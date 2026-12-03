import React, { useMemo, useState } from 'react';
import {
  Archive,
  Code2,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Pin,
  Radio,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { Conversation, Message, MessageAttachment, User } from '../types/chat';
import { sanitizeMediaUrl } from '../utils/chatUtils';
import { AuthenticatedImage } from './AuthenticatedMedia';

interface ContactInfoDrawerProps {
  currentUser?: User;
  conversation: Conversation;
  messages: Message[];
  isOpen: boolean;
  onClose: () => void;
  onTogglePin: (conversationId: string) => void;
  onToggleArchive: (conversationId: string) => void;
  onPreviewImage?: (url: string, title: string) => void;
}

export const ContactInfoDrawer: React.FC<ContactInfoDrawerProps> = ({
  currentUser,
  conversation,
  messages,
  isOpen,
  onClose,
  onTogglePin,
  onToggleArchive,
  onPreviewImage,
}) => {
  const [activeMediaTab, setActiveMediaTab] = useState<'photos' | 'files'>('photos');

  const peer =
    conversation.participants.find((p) => p.id !== 'me') ??
    conversation.participants[0];

  const allAttachments = useMemo(() => {
    const list: MessageAttachment[] = [];
    for (const msg of messages) {
      if (msg.attachments) {
        list.push(...msg.attachments);
      }
    }
    return list;
  }, [messages]);

  const photoAttachments = useMemo(
    () => allAttachments.filter((a) => a.type === 'image'),
    [allAttachments]
  );

  const fileAttachments = useMemo(
    () => allAttachments.filter((a) => a.type !== 'image'),
    [allAttachments]
  );

  if (!isOpen) {
    return null;
  }

  return (
    <aside
      aria-label="Conversation info and shared files"
      className="w-[300px] shrink-0 bg-surface-elevated border-s border-brand-umber/40 flex flex-col h-full overflow-y-auto select-none z-10"
    >
      {/* Drawer Header */}
      <div className="p-4 border-b border-brand-umber/35 flex items-center justify-between sticky top-0 bg-surface-elevated/95 backdrop-blur-md z-10">
        <h3 className="text-sm font-bold text-text-primary">
          {conversation.type === 'group' ? 'Channel Info' : 'Contact Profile'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close info drawer"
          className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Recipient / Group Profile Card */}
      <div className="p-5 border-b border-brand-umber/30 flex flex-col items-center text-center">
        <div className="relative mb-3">
          <div className="w-20 h-20 rounded-full p-0.5 ring-2 ring-brand-amber overflow-hidden bg-surface-card">
            <img
              src={sanitizeMediaUrl(conversation.avatarUrl)}
              alt={conversation.title}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
          <span className="absolute bottom-0.5 end-0.5 w-4 h-4 rounded-full bg-brand-amber border-2 border-surface-elevated" />
        </div>

        <h4 className="text-base font-bold text-text-primary">
          {conversation.title}
        </h4>
        <p className="text-xs text-text-secondary mt-1">
          {conversation.type === 'group'
            ? conversation.subtitle
            : peer?.roleTitle}
        </p>

        {peer?.bio && conversation.type === 'private' && (
          <p className="text-xs text-text-muted leading-relaxed mt-3 px-2">
            {peer.bio}
          </p>
        )}

        {/* Quick Conversation Actions */}
        <div className="grid grid-cols-2 gap-2 w-full mt-4">
          <button
            type="button"
            onClick={() => onTogglePin(conversation.id)}
            className={`py-2 px-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              conversation.isPinned
                ? 'bg-brand-mahogany text-brand-amber border-brand-amber/40'
                : 'bg-surface-canvas text-text-secondary hover:text-text-primary border-brand-umber/40'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
            <span>{conversation.isPinned ? 'Pinned' : 'Pin Chat'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleArchive(conversation.id)}
            className={`py-2 px-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              conversation.isArchived
                ? 'bg-brand-crimson text-white border-brand-crimson'
                : 'bg-surface-canvas text-text-secondary hover:text-text-primary border-brand-umber/40'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{conversation.isArchived ? 'Unarchive' : 'Archive'}</span>
          </button>
        </div>
      </div>

      {/* Laravel Reverb / Sanctum Channel Info */}
      <div className="p-4 border-b border-brand-umber/30 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-text-secondary flex items-center gap-1.5 shrink-0">
            <Radio className="w-3.5 h-3.5 text-brand-mahogany dark:text-brand-amber" />
            <span>Reverb Channel</span>
          </span>
          <span
            dir="ltr"
            className="font-mono text-[11px] font-semibold text-brand-mahogany dark:text-brand-amber truncate"
          >
            {conversation.reverbChannel}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-text-secondary flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-mahogany dark:text-brand-amber" />
            <span>Authorization</span>
          </span>
          <span className="font-mono text-[11px] text-text-primary">
            Sanctum Bearer
          </span>
        </div>
      </div>

      {/* Shared Media Grid (Photos / Files) */}
      <div className="p-4 border-b border-brand-umber/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-text-primary">
            Shared Media &amp; Files
          </span>
          <span className="text-[11px] text-text-muted tabular-nums">
            {allAttachments.length} {allAttachments.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-canvas border border-brand-umber/30">
          <button
            type="button"
            onClick={() => setActiveMediaTab('photos')}
            className={`py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              activeMediaTab === 'photos'
                ? 'bg-brand-mahogany text-[#FDF8F5]'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Images ({photoAttachments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMediaTab('files')}
            className={`py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              activeMediaTab === 'files'
                ? 'bg-brand-mahogany text-[#FDF8F5]'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Files &amp; Code ({fileAttachments.length})</span>
          </button>
        </div>

        {activeMediaTab === 'photos' ? (
          photoAttachments.length === 0 ? (
            <p className="text-xs text-text-muted py-4 text-center">
              No images shared in this conversation yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {photoAttachments.map((photo) => {
                const safePhotoUrl = sanitizeMediaUrl(photo.url);
                return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => safePhotoUrl && onPreviewImage?.(safePhotoUrl, photo.name)}
                  aria-label={`Preview image ${photo.name}`}
                  className="group relative aspect-video rounded-xl overflow-hidden border border-brand-umber/50 bg-[#140906]"
                >
                  {safePhotoUrl && (
                    <AuthenticatedImage
                      src={safePhotoUrl}
                      alt={photo.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  )}
                  <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-brand-amber">
                    <Maximize2 className="w-4 h-4" />
                  </span>
                </button>
                );
              })}
            </div>
          )
        ) : fileAttachments.length === 0 ? (
          <p className="text-xs text-text-muted py-4 text-center">
            No files or snippets shared in this conversation yet.
          </p>
        ) : (
          <div className="space-y-2">
            {fileAttachments.map((file) => (
              <div
                key={file.id}
                className="p-2.5 rounded-xl bg-surface-canvas border border-brand-umber/40 flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-brand-mahogany text-brand-amber flex items-center justify-center shrink-0">
                  {file.type === 'code' ? (
                    <Code2 className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-mono text-text-primary truncate">
                    {file.name}
                  </p>
                  <p className="text-[10px] text-text-muted tabular-nums">
                    {file.sizeLabel}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Group Members / Participants List with Online Badges */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-brand-mahogany dark:text-brand-amber" />
            <span>Channel Participants</span>
          </span>
          <span className="text-[11px] text-text-muted tabular-nums">
            {conversation.participants.length} {conversation.participants.length === 1 ? 'member' : 'members'}
          </span>
        </div>

        <div className="space-y-2">
          {conversation.participants.map((rawMember) => {
            const member =
              rawMember.id === 'me' && currentUser ? currentUser : rawMember;
            const isMemberOnline = member.presence === 'online';
            return (
              <div
                key={member.id}
                className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-surface-canvas/70 border border-brand-umber/30"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={sanitizeMediaUrl(member.avatarUrl)}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    {isMemberOnline && (
                      <span className="absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-brand-amber border border-surface-canvas" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-text-primary truncate">
                      {member.name} {member.id === 'me' ? '(You)' : ''}
                    </p>
                    <p className="text-[10px] text-text-muted truncate">
                      {member.id === 'me' && member.bio
                        ? member.bio
                        : member.department ?? member.roleTitle}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-semibold shrink-0 ${
                    isMemberOnline
                      ? 'text-brand-mahogany dark:text-brand-amber'
                      : 'text-text-muted'
                  }`}
                >
                  {isMemberOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
