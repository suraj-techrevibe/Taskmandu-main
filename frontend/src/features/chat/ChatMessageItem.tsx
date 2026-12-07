import React, { useState } from 'react';
import {
  AlertCircle,
  CornerUpLeft,
  Pencil,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import type { ChatMessageDoc } from '../../services/chat';
import EmojiPicker from './EmojiPicker';
import { QUICK_REACTION_EMOJIS } from './emojiCatalog';

interface ChatMessageItemProps {
  message: ChatMessageDoc;
  currentUserId: string;
  isAdminRole: boolean;
  groupedWithPrev: boolean;
  dateDividerLabel: string | null;
  isHighlighted: boolean;
  isEditing: boolean;
  editingText: string;
  onChangeEditingText: (text: string) => void;
  onStartEdit: (message: ChatMessageDoc) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onDelete: (messageId: string) => void;
  onReply: (message: ChatMessageDoc) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onJumpToMessage: (messageId: string) => void;
  setMessageNode?: (messageId: string, el: HTMLDivElement | null) => void;
}

export default function ChatMessageItem({
  message,
  currentUserId,
  isAdminRole,
  groupedWithPrev,
  dateDividerLabel,
  isHighlighted,
  isEditing,
  editingText,
  onChangeEditingText,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onReply,
  onToggleReaction,
  onJumpToMessage,
  setMessageNode,
}: ChatMessageItemProps) {
  const [reactionPickerOpen, setReactionPickerOpen] = useState(false);

  const isSystem = message.senderId === 'system';
  const isMe = message.senderId === currentUserId;
  const isTemp = message.id.startsWith('temp-');
  const initials =
    message.senderName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() ?? '')
      .join('') || 'U';
  const timeLabel = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isSystem) {
    return (
      <>
        {dateDividerLabel && <DateDivider label={dateDividerLabel} />}
        <div className="my-2 flex justify-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3.5 py-1 text-[11px] font-medium text-slate-500 shadow-2xs">
            <AlertCircle className="h-3.5 w-3.5 text-slate-400" />
            <span>{message.text}</span>
          </div>
        </div>
      </>
    );
  }

  const reactions = (message.reactions ?? []).filter((r) => r.users.length > 0);

  return (
    <>
      {dateDividerLabel && <DateDivider label={dateDividerLabel} />}

      <div
        ref={(el) => setMessageNode?.(message.id, el)}
        className={`group relative flex gap-2.5 ${groupedWithPrev ? 'mt-1' : 'mt-4'} ${
          isMe ? 'justify-end' : 'justify-start'
        }`}
      >
        {/* Left Avatar (for received messages) */}
        {!isMe && (
          <div className="w-8 shrink-0">
            {!groupedWithPrev && (
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-xs font-bold text-teal-800 ring-1 ring-teal-200/70">
                {initials}
              </div>
            )}
          </div>
        )}

        <div
          className={`relative flex max-w-[82%] flex-col sm:max-w-[70%] ${
            isMe ? 'items-end' : 'items-start'
          }`}
        >
          {/* Author + Timestamp Header (first message in group) */}
          {!groupedWithPrev && (
            <div
              className={`mb-1 flex items-baseline gap-2 px-1 text-[11px] ${
                isMe ? 'flex-row-reverse' : ''
              }`}
            >
              <span className="font-semibold text-slate-900">
                {isMe ? 'You' : message.senderName}
              </span>
              {message.senderRole && !isMe && (
                <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                  {message.senderRole}
                </span>
              )}
              <span className="text-[10px] font-medium text-slate-400">{timeLabel}</span>
            </div>
          )}

          {/* Message Bubble */}
          {isEditing ? (
            <div className="w-full min-w-[260px] space-y-2 rounded-2xl border border-teal-300 bg-white p-2.5 shadow-sm sm:min-w-[340px]">
              <textarea
                value={editingText}
                onChange={(event) => onChangeEditingText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    onSaveEdit();
                  } else if (event.key === 'Escape') {
                    onCancelEdit();
                  }
                }}
                autoFocus
                rows={3}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-[13px] text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onSaveEdit}
                  className="cursor-pointer rounded-lg bg-teal-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`relative rounded-2xl border px-3.5 py-2.5 text-[13px] leading-relaxed shadow-2xs transition duration-300 ${
                isMe
                  ? 'border-[#C7EAE3] bg-[#E8F6F3] text-slate-900 rounded-tr-sm'
                  : message.isNotice
                  ? 'border-rose-200 bg-rose-50/90 text-slate-900 rounded-tl-sm'
                  : 'border-slate-200/80 bg-white text-slate-800 rounded-tl-sm'
              } ${isHighlighted ? 'ring-2 ring-teal-500 ring-offset-2' : ''}`}
            >
              {/* Floating Hover / Focus Action Toolbar */}
              {!isTemp && (
                <div
                  className={`absolute -top-4 z-20 flex items-center gap-0.5 rounded-full border border-slate-200 bg-white px-1.5 py-0.5 shadow-md transition-opacity duration-150 ${
                    isMe ? 'right-1' : 'left-1'
                  } ${
                    reactionPickerOpen
                      ? 'opacity-100'
                      : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100'
                  }`}
                >
                  {QUICK_REACTION_EMOJIS.slice(0, 5).map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onToggleReaction(message.id, emoji)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm transition hover:scale-115 hover:bg-slate-100"
                      title={`React with ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}

                  <EmojiPicker
                    open={reactionPickerOpen}
                    onOpenChange={setReactionPickerOpen}
                    align={isMe ? 'end' : 'start'}
                    side="top"
                    onSelect={(emoji) => onToggleReaction(message.id, emoji)}
                    trigger={
                      <button
                        type="button"
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-teal-700"
                        title="Add reaction"
                        aria-label="Add reaction"
                      >
                        <SmilePlus className="h-3.5 w-3.5" />
                      </button>
                    }
                  />

                  <span className="mx-0.5 h-3.5 w-px bg-slate-200" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => onReply(message)}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-teal-700"
                    title="Reply to message"
                    aria-label="Reply to message"
                  >
                    <CornerUpLeft className="h-3.5 w-3.5" />
                  </button>

                  {isMe && (
                    <button
                      type="button"
                      onClick={() => onStartEdit(message)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
                      title="Edit message"
                      aria-label="Edit message"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {(isMe || isAdminRole) && (
                    <button
                      type="button"
                      onClick={() => onDelete(message.id)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                      title="Delete message"
                      aria-label="Delete message"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Quoted Reply Snippet */}
              {message.replyTo && (
                <button
                  type="button"
                  onClick={() => onJumpToMessage(message.replyTo!.messageId)}
                  className={`mb-2 block w-full cursor-pointer rounded-lg border-l-3 px-2.5 py-1.5 text-left transition ${
                    isMe
                      ? 'border-teal-700 bg-white/75 hover:bg-white'
                      : 'border-teal-600 bg-slate-50 hover:bg-slate-100/80'
                  }`}
                >
                  <p className="text-[10.5px] font-bold text-teal-800">
                    {message.replyTo.senderName}
                  </p>
                  <p className="line-clamp-2 text-[11px] text-slate-600">
                    {message.replyTo.textPreview}
                  </p>
                </button>
              )}

              {/* Rich Content */}
              <div
                className="chat-message-html whitespace-pre-wrap break-words [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-1 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: message.text }}
              />

              {/* Subtle inline meta (grouped timestamps + edited flag) */}
              {(groupedWithPrev || message.isEdited) && (
                <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
                  {message.isEdited && <span>(edited)</span>}
                  {groupedWithPrev && <span>{timeLabel}</span>}
                </div>
              )}
            </div>
          )}

          {/* Reactions Pill Row */}
          {reactions.length > 0 && (
            <div className={`mt-1.5 flex flex-wrap gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
              {reactions.map((reaction) => {
                const reactedByMe = reaction.users.some((u) => u.userId === currentUserId);
                const reactorNames = reaction.users
                  .map((u) => (u.userId === currentUserId ? 'You' : u.name))
                  .join(', ');
                return (
                  <Tooltip key={reaction.emoji}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => onToggleReaction(message.id, reaction.emoji)}
                        className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs font-semibold transition ${
                          reactedByMe
                            ? 'border-teal-300 bg-teal-50 text-teal-900 shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-sm leading-none">{reaction.emoji}</span>
                        <span className="text-[11px] tabular-nums">{reaction.users.length}</span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" sideOffset={4}>
                      <span className="text-[11px] font-medium">{reactorNames}</span>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function DateDivider({ label }: { label: string }) {
  return (
    <div className="my-4 flex items-center gap-3">
      <div className="h-px flex-1 bg-slate-200/80" />
      <span className="rounded-full border border-slate-200/80 bg-white px-3 py-0.5 text-[10.5px] font-semibold text-slate-500 shadow-2xs">
        {label}
      </span>
      <div className="h-px flex-1 bg-slate-200/80" />
    </div>
  );
}
