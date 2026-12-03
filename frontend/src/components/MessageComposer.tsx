import React, { useRef, useState } from 'react';
import {
  Code2,
  FileText,
  Image as ImageIcon,
  Mic,
  Paperclip,
  Reply,
  Send,
  Smile,
  Square,
  X,
} from 'lucide-react';
import type { MessageAttachment, ReplyReference } from '../types/chat';

interface MessageComposerProps {
  onSendMessage: (content: string, attachments?: MessageAttachment[]) => void;
  onUserTyping: () => void;
  replyingTo: ReplyReference | null;
  onCancelReply: () => void;
}

const QUICK_EMOJIS = ['✨', '🚀', '🔥', '👏', '✅', '⚡', '💡', '🎯', '🙏', '❤️'];

export const MessageComposer: React.FC<MessageComposerProps> = ({
  onSendMessage,
  onUserTyping,
  replyingTo,
  onCancelReply,
}) => {
  const [text, setText] = useState('');
  const [stagedAttachments, setStagedAttachments] = useState<MessageAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recordingIntervalRef = useRef<number | null>(null);

  const adjustTextareaHeight = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    adjustTextareaHeight(e.target);
    if (e.target.value.trim().length > 0) {
      onUserTyping();
    }
  };

  const handleSubmit = () => {
    if (!text.trim() && stagedAttachments.length === 0) {
      return;
    }
    onSendMessage(
      text,
      stagedAttachments.length > 0 ? stagedAttachments : undefined
    );
    setText('');
    setStagedAttachments([]);
    setIsEmojiOpen(false);
    setIsAttachmentMenuOpen(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleAddPresetAttachment = (preset: 'code' | 'pdf') => {
    if (preset === 'code') {
      setStagedAttachments((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          type: 'code',
          name: 'routes/channels.php',
          sizeLabel: '1.8 KB',
          url: '#channels-code',
          mimeType: 'text/x-php',
          codeSnippet: `Broadcast::channel('chat.{conversationId}', function (User $user, string $conversationId) {\n  return $user->canJoinConversation($conversationId)\n    ? ['id' => $user->id, 'name' => $user->name]\n    : false;\n});`,
        },
      ]);
    } else {
      setStagedAttachments((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          type: 'file',
          name: 'EmberChat-LoadTest-Report-2026.pdf',
          sizeLabel: '1.2 MB',
          url: '#pdf-report',
          mimeType: 'application/pdf',
        },
      ]);
    }
    setIsAttachmentMenuOpen(false);
  };

  const ALLOWED_FILE_EXTENSIONS = new Set([
    'jpg',
    'jpeg',
    'png',
    'webp',
    'pdf',
    'txt',
    'ogg',
    'mp3',
  ]);
  const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

  const handleLocalFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    setAttachmentError(null);

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_FILE_EXTENSIONS.has(ext)) {
      setAttachmentError(
        `Unsupported file type ".${ext}". Allowed: jpg, png, webp, pdf, txt, ogg, mp3.`
      );
      setIsAttachmentMenuOpen(false);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setAttachmentError('File size exceeds the 5 MB security limit.');
      setIsAttachmentMenuOpen(false);
      e.target.value = '';
      return;
    }

    const attType: MessageAttachment['type'] = file.type.startsWith('image/')
      ? 'image'
      : file.type.startsWith('audio/')
      ? 'audio'
      : 'file';

    setStagedAttachments((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        type: attType,
        name: file.name,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        url: '#pending-upload',
        mimeType: file.type || 'application/octet-stream',
        rawFile: file,
      },
    ]);
    setIsAttachmentMenuOpen(false);
    e.target.value = '';
  };

  const toggleVoiceRecording = () => {
    if (isRecordingVoice) {
      if (recordingIntervalRef.current) {
        window.clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }
      const secs = Math.max(1, recordingSeconds);
      setIsRecordingVoice(false);
      setRecordingSeconds(0);
      onSendMessage(
        `Recorded voice note (${secs}s)`,
        [
          {
            id: crypto.randomUUID(),
            type: 'file',
            name: `Voice-Note-${secs}s.ogg`,
            sizeLabel: `${secs * 14} KB`,
            url: '#voice-note',
            mimeType: 'audio/ogg',
          },
        ]
      );
    } else {
      setIsRecordingVoice(true);
      setRecordingSeconds(0);
      recordingIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    }
  };

  return (
    <footer className="bg-surface-elevated border-t border-brand-umber/40 px-4 py-3 select-none relative">
      {/* Reply-To Banner */}
      {replyingTo && (
        <div className="mb-2.5 p-2.5 rounded-xl bg-surface-canvas border border-brand-amber/40 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-brand-amber">
              <Reply className="w-3.5 h-3.5 shrink-0" />
              <span>Replying to {replyingTo.senderName}</span>
            </div>
            <p className="text-xs text-text-secondary truncate mt-0.5">
              {replyingTo.excerpt}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="p-1 rounded-lg text-text-muted hover:text-text-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Attachment Validation Feedback */}
      {attachmentError && (
        <div
          role="alert"
          className="mb-2 px-3 py-2 rounded-xl bg-[#3B0A0A] border border-[#FF5A4E] text-[#FDF8F5] text-xs flex items-center justify-between gap-2"
        >
          <span>{attachmentError}</span>
          <button
            type="button"
            onClick={() => setAttachmentError(null)}
            aria-label="Dismiss attachment error"
            className="text-[#FF5A4E] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Staged Attachments Preview Row */}
      {stagedAttachments.length > 0 && (
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          {stagedAttachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-canvas border border-brand-umber/50 text-xs"
            >
              <FileText className="w-3.5 h-3.5 text-brand-amber shrink-0" />
              <span className="font-mono text-text-primary truncate max-w-[180px]">
                {att.name}
              </span>
              <button
                type="button"
                onClick={() =>
                  setStagedAttachments((prev) =>
                    prev.filter((item) => item.id !== att.id)
                  )
                }
                aria-label={`Remove attachment ${att.name}`}
                className="text-text-muted hover:text-brand-crimson"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Popover: Attachment Menu */}
      {isAttachmentMenuOpen && (
        <div className="absolute bottom-16 start-4 z-20 w-72 rounded-2xl bg-surface-elevated border border-brand-umber/60 shadow-xl p-2 space-y-1">
          <button
            type="button"
            onClick={() => handleAddPresetAttachment('code')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-text-primary hover:bg-surface-hover transition-colors text-start"
          >
            <Code2 className="w-4 h-4 text-brand-amber shrink-0" />
            <span>Attach Laravel Reverb Channel Snippet</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddPresetAttachment('pdf')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-text-primary hover:bg-surface-hover transition-colors text-start"
          >
            <FileText className="w-4 h-4 text-brand-crimson shrink-0" />
            <span>Attach Load Test Report (PDF)</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-text-primary hover:bg-surface-hover transition-colors text-start"
          >
            <ImageIcon className="w-4 h-4 text-brand-amber shrink-0" />
            <span>Choose file from device...</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,.txt,.ogg,.mp3"
            onChange={handleLocalFilePicked}
            className="hidden"
          />
        </div>
      )}

      {/* Popover: Emoji Picker */}
      {isEmojiOpen && (
        <div className="absolute bottom-16 start-14 z-20 rounded-2xl bg-surface-elevated border border-brand-umber/60 shadow-xl p-2.5 flex items-center gap-1.5">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                setText((prev) => `${prev}${emoji}`);
                setIsEmojiOpen(false);
                textareaRef.current?.focus();
              }}
              aria-label={`Insert emoji ${emoji}`}
              className="w-8 h-8 rounded-lg hover:bg-surface-hover flex items-center justify-center text-base transition-transform hover:scale-110"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Main Composer Input Row */}
      <div className="flex items-end gap-1.5 sm:gap-2">
        {/* Attachment Trigger */}
        <button
          type="button"
          onClick={() => {
            setIsAttachmentMenuOpen((v) => !v);
            setIsEmojiOpen(false);
          }}
          aria-label="Attach file or code snippet"
          title="Attach file or code"
          className={`p-2 sm:p-2.5 rounded-xl border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber ${
            isAttachmentMenuOpen
              ? 'bg-brand-mahogany text-brand-amber border-brand-amber/50'
              : 'bg-surface-canvas text-text-secondary hover:text-text-primary border-brand-umber/40'
          }`}
        >
          <Paperclip className="w-4 h-4" />
        </button>

        {/* Emoji Trigger */}
        <button
          type="button"
          onClick={() => {
            setIsEmojiOpen((v) => !v);
            setIsAttachmentMenuOpen(false);
          }}
          aria-label="Insert emoji"
          title="Emoji picker"
          className={`hidden sm:flex p-2.5 rounded-xl border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber ${
            isEmojiOpen
              ? 'bg-brand-mahogany text-brand-amber border-brand-amber/50'
              : 'bg-surface-canvas text-text-secondary hover:text-text-primary border-brand-umber/40'
          }`}
        >
          <Smile className="w-4 h-4" />
        </button>

        {/* Auto-Expanding Textarea or Live Voice Recording Bar */}
        <div className="flex-1 min-w-0">
          {isRecordingVoice ? (
            <div className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-brand-mahogany/90 border border-brand-crimson text-[#FDF8F5] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-crimson animate-ping" />
                <span>Recording voice note...</span>
              </div>
              <span className="font-mono text-xs text-brand-amber tabular-nums">
                00:{String(recordingSeconds).padStart(2, '0')}
              </span>
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              placeholder="Write a message..."
              aria-label="Message content"
              className="w-full px-3 sm:px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl bg-surface-canvas text-text-primary placeholder:text-text-muted border border-brand-umber/60 focus:outline-none focus:ring-2 focus:ring-brand-amber focus:border-brand-amber resize-none leading-relaxed block"
            />
          )}
        </div>

        {/* Voice Note Button */}
        <button
          type="button"
          onClick={toggleVoiceRecording}
          aria-label={isRecordingVoice ? 'Stop recording and send voice note' : 'Record voice note'}
          title={isRecordingVoice ? 'Send voice note' : 'Record voice note'}
          className={`p-2 sm:p-2.5 rounded-xl border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber ${
            isRecordingVoice
              ? 'bg-brand-crimson text-white border-brand-amber'
              : 'bg-surface-canvas text-text-secondary hover:text-text-primary border-brand-umber/40'
          }`}
        >
          {isRecordingVoice ? (
            <Square className="w-4 h-4 fill-current" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </button>

        {/* Prominent Send Button */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!text.trim() && stagedAttachments.length === 0}
          aria-label="Send message"
          className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-brand-crimson hover:bg-brand-mahogany disabled:opacity-45 disabled:pointer-events-none text-white font-semibold text-xs flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 rtl:-scale-x-100" />
        </button>
      </div>
    </footer>
  );
};
