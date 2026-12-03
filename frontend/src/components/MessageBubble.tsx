import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock,
  Code2,
  Copy,
  Download,
  FileText,
  Maximize2,
  Reply,
  SmilePlus,
} from 'lucide-react';
import type { Message, ReplyReference, User } from '../types/chat';
import { REACTION_EMOJIS, sanitizeMediaUrl } from '../utils/chatUtils';
import { apiDownloadBlob } from '../lib/api';
import { AuthenticatedImage } from './AuthenticatedMedia';

interface MessageBubbleProps {
  message: Message;
  sender?: User;
  isOwn: boolean;
  isGroupChat: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  onReply: (replyRef: ReplyReference) => void;
  onToggleReaction?: (messageId: string, emoji: string) => void;
  onScrollToMessage?: (messageId: string) => void;
  onPreviewImage?: (url: string, title: string) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  sender,
  isOwn,
  isGroupChat,
  isFirstInGroup,
  isLastInGroup,
  onReply,
  onToggleReaction,
  onScrollToMessage,
  onPreviewImage,
}) => {
  const [copied, setCopied] = useState(false);
  const [isReactionPickerOpen, setIsReactionPickerOpen] = useState(false);

  const handleCopyText = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(message.content).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const handleReplyClick = () => {
    onReply({
      messageId: message.id,
      senderId: message.senderId,
      senderName: isOwn ? 'You' : sender?.name ?? 'User',
      excerpt:
        message.content.length > 75
          ? `${message.content.slice(0, 75)}...`
          : message.content,
    });
  };

  const handleSelectReaction = (emoji: string) => {
    onToggleReaction?.(message.id, emoji);
    setIsReactionPickerOpen(false);
  };

  const reactions = message.reactions ?? [];

  return (
    <div
      id={`msg-${message.id}`}
      className={`group flex items-end gap-2.5 ${
        isOwn ? 'justify-end' : 'justify-start'
      } ${isFirstInGroup ? 'mt-3.5' : 'mt-1'}`}
    >
      {/* Incoming Sender Avatar in Group or Private Chats (Left side in LTR) */}
      {!isOwn && (
        <div className="w-8 shrink-0 order-1">
          {isLastInGroup && sender ? (
            <img
              src={sanitizeMediaUrl(sender.avatarUrl)}
              alt={sender.name}
              title={sender.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-brand-umber/60"
            />
          ) : (
            <div className="w-8 h-8" />
          )}
        </div>
      )}

      {/* Message Bubble Container */}
      <div
        className={`relative max-w-[82%] sm:max-w-[70%] lg:max-w-[62%] rounded-2xl px-4 py-2.5 transition-all order-2 ${
          isOwn
            ? 'bg-brand-mahogany text-[#FDF8F5] border border-brand-amber/20 shadow-sm'
            : 'bg-surface-bubble-in text-text-primary border border-brand-umber/40 shadow-xs'
        } ${
          isOwn && isLastInGroup
            ? 'rounded-ee-sm'
            : !isOwn && isLastInGroup
            ? 'rounded-es-sm'
            : ''
        }`}
      >
        {/* Interactive Floating Emoji Reaction Picker Popover */}
        {isReactionPickerOpen && (
          <div
            role="toolbar"
            aria-label="Choose emoji reaction"
            data-testid={`reaction-picker-popover-${message.id}`}
            className={`absolute -top-12 ${
              isOwn ? 'end-2' : 'start-2'
            } z-30 px-2 py-1.5 rounded-2xl bg-[#12141C]/95 backdrop-blur-md border border-[#3B82F6]/45 shadow-2xl flex items-center gap-1`}
          >
            {REACTION_EMOJIS.map((emoji) => {
              const isSelectedByMe = reactions.some(
                (r) => r.emoji === emoji && r.reactedByMe
              );
              return (
                <button
                  key={emoji}
                  type="button"
                  data-testid={`pick-reaction-${message.id}-${emoji}`}
                  aria-label={`React with ${emoji}`}
                  onClick={() => handleSelectReaction(emoji)}
                  className={`w-8 h-8 rounded-xl text-base flex items-center justify-center transition-all hover:scale-125 cursor-pointer ${
                    isSelectedByMe
                      ? 'bg-[#3B82F6]/30 ring-1 ring-[#3B82F6]'
                      : 'hover:bg-white/10'
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        )}

        {/* Sender Name Header (in Group Chats for first message in a consecutive block) */}
        {!isOwn && isGroupChat && isFirstInGroup && sender && (
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold text-brand-mahogany dark:text-brand-amber">
              {sender.name}
            </span>
            <span className="text-[10px] text-text-secondary">
              {sender.roleTitle.split('(')[0]}
            </span>
          </div>
        )}

        {/* Reply-To Quoted Preview Block */}
        {message.replyTo && (
          <button
            type="button"
            onClick={() => onScrollToMessage?.(message.replyTo!.messageId)}
            className={`w-full text-start mb-2 p-2 rounded-xl border transition-colors block cursor-pointer ${
              isOwn
                ? 'bg-black/25 border-brand-amber/30 hover:bg-black/35'
                : 'bg-black/10 dark:bg-black/20 border-brand-umber/50 hover:bg-black/15'
            }`}
          >
            <div
              className={`flex items-center gap-1.5 text-[11px] font-semibold mb-0.5 ${
                isOwn ? 'text-brand-amber' : 'text-brand-mahogany dark:text-brand-amber'
              }`}
            >
              <Reply className="w-3 h-3 shrink-0" />
              <span>Replying to {message.replyTo.senderName}</span>
            </div>
            <p
              className={`text-xs truncate ${
                isOwn ? 'text-[#D7C5B8]' : 'text-text-secondary'
              }`}
            >
              {message.replyTo.excerpt}
            </p>
          </button>
        )}

        {/* Attachments Grid (Images, Files, Code Snippets) */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="space-y-2 mb-2">
            {message.attachments.map((att) => {
              if (att.type === 'image') {
                const safeImgUrl = sanitizeMediaUrl(att.url);
                return (
                  <div
                    key={att.id}
                    className="relative rounded-xl overflow-hidden border border-brand-umber/40 bg-[#140906] group/img"
                  >
                    {safeImgUrl && (
                      <AuthenticatedImage
                        src={safeImgUrl}
                        alt={att.name}
                        className="w-full max-h-60 object-cover block"
                      />
                    )}
                    <div className="p-2 bg-gradient-to-t from-black/85 via-black/50 to-transparent flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-[#FDF8F5] truncate">
                          {att.name}
                        </p>
                        <p className="text-[10px] text-[#D7C5B8] tabular-nums">
                          {att.sizeLabel}
                        </p>
                      </div>
                      {onPreviewImage && safeImgUrl && (
                        <button
                          type="button"
                          onClick={() => onPreviewImage(safeImgUrl, att.name)}
                          aria-label={`Expand image ${att.name}`}
                          className="p-1.5 rounded-lg bg-brand-mahogany/90 text-brand-amber hover:bg-brand-crimson hover:text-white transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              if (att.type === 'code' && att.codeSnippet) {
                return (
                  <div
                    key={att.id}
                    className="rounded-xl overflow-hidden border border-brand-umber/50 bg-[#140906] text-[#FDF8F5]"
                  >
                    <div className="px-3 py-1.5 bg-black/40 border-b border-brand-umber/40 flex items-center justify-between text-[11px] font-mono text-brand-amber">
                      <span className="flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5" />
                        {att.name}
                      </span>
                      <span className="text-[#D7C5B8]">{att.sizeLabel}</span>
                    </div>
                    <pre
                      dir="ltr"
                      className="p-3 text-xs font-mono overflow-x-auto text-[#FDF8F5] leading-relaxed"
                    >
                      <code>{att.codeSnippet}</code>
                    </pre>
                  </div>
                );
              }

              return (
                <div
                  key={att.id}
                  className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border ${
                    isOwn
                      ? 'bg-black/25 border-brand-amber/25'
                      : 'bg-surface-canvas/60 border-brand-umber/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-brand-crimson/20 border border-brand-crimson/40 flex items-center justify-center text-brand-amber shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-medium truncate">
                        {att.name}
                      </p>
                      <p
                        className={`text-[10px] tabular-nums ${
                          isOwn ? 'text-[#D7C5B8]' : 'text-text-muted'
                        }`}
                      >
                        {att.sizeLabel} · {att.mimeType.split('/')[1]?.toUpperCase()}
                      </p>
                    </div>
                  </div>
                  {att.url.startsWith('/api/attachments/') ? (
                    <button
                      type="button"
                      onClick={() => {
                        apiDownloadBlob(att.url)
                          .then((blob) => {
                            const dlUrl = URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = dlUrl;
                            link.download = att.name;
                            document.body.appendChild(link);
                            link.click();
                            link.remove();
                            URL.revokeObjectURL(dlUrl);
                          })
                          .catch(() => {});
                      }}
                      title="Download secure attachment"
                      aria-label={`Download ${att.name}`}
                      className="p-1.5 rounded-lg text-brand-amber hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  ) : (
                    <span
                      title="Ready to download"
                      className="p-1.5 rounded-lg text-brand-amber hover:bg-white/10 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Message Body Text */}
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </p>

        {/* Interactive Emoji Reaction Count Badges Row */}
        {reactions.length > 0 && (
          <div
            data-testid={`reactions-row-${message.id}`}
            className="flex items-center flex-wrap gap-1.5 mt-2 pt-1"
          >
            {reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                type="button"
                data-testid={`reaction-badge-${message.id}-${reaction.emoji}`}
                onClick={() => onToggleReaction?.(message.id, reaction.emoji)}
                title={
                  reaction.users && reaction.users.length > 0
                    ? `Reacted by: ${reaction.users.join(', ')}`
                    : `Reaction ${reaction.emoji}`
                }
                className={`px-2 py-0.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 border transition-all cursor-pointer select-none ${
                  reaction.reactedByMe
                    ? isOwn
                      ? 'bg-black/35 border-[#10B981] text-white shadow-xs'
                      : 'bg-[#3B82F6]/20 border-[#3B82F6] text-white shadow-xs'
                    : isOwn
                    ? 'bg-black/20 border-white/20 text-white/90 hover:bg-black/30'
                    : 'bg-app-canvas/80 border-app-border text-text-secondary hover:text-text-primary'
                }`}
              >
                <span>{reaction.emoji}</span>
                <span className="text-[11px] tabular-nums font-bold">
                  {reaction.count}
                </span>
              </button>
            ))}

            {/* Quick + button next to existing reaction badges */}
            <button
              type="button"
              onClick={() => setIsReactionPickerOpen((v) => !v)}
              aria-label="Add new reaction"
              title="Add emoji reaction"
              className={`w-6 h-6 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                isOwn
                  ? 'bg-black/20 border-white/20 text-white/80 hover:text-white hover:bg-black/35'
                  : 'bg-app-canvas/80 border-app-border text-text-secondary hover:text-text-primary'
              }`}
            >
              <SmilePlus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Bottom Metadata Row: Quick Actions (Reaction Picker, Reply, Copy) + Timestamp + Delivery Status */}
        <div className="flex items-center justify-between gap-3 mt-1.5 pt-0.5 select-none">
          <div className="flex items-center gap-1 opacity-85 sm:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            {/* Reaction Picker Trigger Button */}
            <button
              type="button"
              data-testid={`open-reaction-picker-${message.id}`}
              onClick={() => setIsReactionPickerOpen((v) => !v)}
              aria-label="React to message"
              title="Emoji reaction"
              className={`p-1 rounded-md text-[11px] flex items-center gap-1 transition-colors cursor-pointer ${
                isOwn
                  ? 'text-white/80 hover:text-brand-amber hover:bg-white/10'
                  : 'text-text-secondary hover:text-text-primary hover:bg-black/10'
              }`}
            >
              <SmilePlus className="w-3.5 h-3.5" />
              <span>React</span>
            </button>

            <button
              type="button"
              onClick={handleReplyClick}
              aria-label={`Reply to message: ${message.content.slice(0, 20)}`}
              title="Reply to this message"
              className={`p-1 rounded-md text-[11px] flex items-center gap-1 transition-colors cursor-pointer ${
                isOwn
                  ? 'text-white/80 hover:text-brand-amber hover:bg-white/10'
                  : 'text-text-secondary hover:text-text-primary hover:bg-black/10'
              }`}
            >
              <Reply className="w-3 h-3" />
              <span>Reply</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              aria-label="Copy message text"
              title="Copy message text"
              className={`p-1 rounded-md text-[11px] flex items-center gap-1 transition-colors cursor-pointer ${
                isOwn
                  ? 'text-white/80 hover:text-brand-amber hover:bg-white/10'
                  : 'text-text-secondary hover:text-text-primary hover:bg-black/10'
              }`}
            >
              <Copy className="w-3 h-3" />
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 ms-auto">
            <span
              className={`text-[11px] tabular-nums ${
                isOwn ? 'text-white/80' : 'text-text-secondary'
              }`}
            >
              {message.timeLabel}
            </span>

            {/* Delivery States for Outgoing Messages */}
            {isOwn && (
              <span
                data-testid={`message-status-${message.status}`}
                className="inline-flex items-center"
              >
                {message.status === 'sending' && (
                  <span
                    title="Sending (Optimistic UI)"
                    className="inline-flex items-center gap-0.5 text-[10px] text-white/80"
                  >
                    <Clock className="w-3.5 h-3.5 animate-pulse text-brand-amber" />
                  </span>
                )}
                {message.status === 'sent' && (
                  <span
                    title="Sent to server"
                    className="inline-flex items-center text-white/80"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
                {message.status === 'read' && (
                  <span
                    title="Seen"
                    className="inline-flex items-center text-brand-amber"
                  >
                    <CheckCheck className="w-4 h-4 text-brand-amber" />
                  </span>
                )}
                {message.status === 'failed' && (
                  <span
                    title="Delivery failed"
                    className="inline-flex items-center text-[#EF4444]"
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                  </span>
                )}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
