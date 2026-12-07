import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CornerUpLeft,
  Italic,
  List,
  ListOrdered,
  Lock,
  Send,
  Smile,
  Strikethrough,
  Type,
  Underline,
  X,
  Zap,
} from 'lucide-react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import type { ChatGroupDoc, ChatMessageDoc } from '../../services/chat';
import EmojiPicker from './EmojiPicker';
import { stripChatHtml } from './emojiCatalog';

interface ChatComposerProps {
  activeGroup: ChatGroupDoc;
  canPost: boolean;
  value: string;
  onChange: (value: string) => void;
  quillRef: React.RefObject<ReactQuill | null>;
  replyingTo: ChatMessageDoc | null;
  onCancelReply: () => void;
  onSend: (event: React.FormEvent) => void;
  onInsertEodTemplate: () => void;
}

export default function ChatComposer({
  activeGroup,
  canPost,
  value,
  onChange,
  quillRef,
  replyingTo,
  onCancelReply,
  onSend,
  onInsertEodTemplate,
}: ChatComposerProps) {
  const [showFormatting, setShowFormatting] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const lastSelectionIndexRef = useRef<number | null>(null);

  const hasContent = stripChatHtml(value).length > 0;

  const rememberSelection = () => {
    const editor = quillRef.current?.getEditor();
    const sel = editor?.getSelection();
    if (sel) lastSelectionIndexRef.current = sel.index;
  };

  const handleInsertEmoji = (emoji: string) => {
    const editor = quillRef.current?.getEditor();
    if (!editor) return;

    const fallbackIndex = Math.max(0, editor.getLength() - 1);
    const insertAt = lastSelectionIndexRef.current ?? editor.getSelection()?.index ?? fallbackIndex;
    editor.insertText(insertAt, emoji, 'user');
    editor.setSelection(insertAt + emoji.length, 0, 'silent');
    lastSelectionIndexRef.current = insertAt + emoji.length;
    onChange(editor.root.innerHTML);
  };

  if (!canPost) {
    return (
      <div className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-3.5">
        <div className="flex items-center justify-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 px-4 py-3 text-xs font-semibold text-rose-700">
          <Lock className="h-4 w-4 shrink-0" />
          <span>Only administrators and team leads can post in this locked channel.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-3">
      <form onSubmit={onSend} className="space-y-2">
        {/* Quoted Reply Banner */}
        {replyingTo && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200/80 bg-teal-50/70 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <CornerUpLeft className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <div className="min-w-0 border-l-2 border-teal-600 pl-2">
                <p className="text-[11px] font-bold text-teal-900">
                  Replying to {replyingTo.senderName}
                </p>
                <p className="truncate text-[11px] text-slate-600">
                  {stripChatHtml(replyingTo.text) || '(message)'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancelReply}
              className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-white hover:text-slate-700"
              aria-label="Cancel reply"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Optional Rich Formatting Toolbar + EOD Shortcut */}
        {(showFormatting || activeGroup.category === 'EOD') && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            {showFormatting ? (
              <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50/80 p-0.5">
                <FormatBtn
                  title="Bold (Ctrl+B)"
                  onClick={() => quillRef.current?.getEditor()?.format('bold', true)}
                >
                  <Bold className="h-3.5 w-3.5" />
                </FormatBtn>
                <FormatBtn
                  title="Italic (Ctrl+I)"
                  onClick={() => quillRef.current?.getEditor()?.format('italic', true)}
                >
                  <Italic className="h-3.5 w-3.5" />
                </FormatBtn>
                <FormatBtn
                  title="Underline (Ctrl+U)"
                  onClick={() => quillRef.current?.getEditor()?.format('underline', true)}
                >
                  <Underline className="h-3.5 w-3.5" />
                </FormatBtn>
                <FormatBtn
                  title="Strikethrough"
                  onClick={() => quillRef.current?.getEditor()?.format('strike', true)}
                >
                  <Strikethrough className="h-3.5 w-3.5" />
                </FormatBtn>
                <span className="mx-1 h-4 w-px bg-slate-200" />
                <FormatBtn
                  title="Bullet List"
                  onClick={() => quillRef.current?.getEditor()?.format('list', 'bullet')}
                >
                  <List className="h-3.5 w-3.5" />
                </FormatBtn>
                <FormatBtn
                  title="Numbered List"
                  onClick={() => quillRef.current?.getEditor()?.format('list', 'ordered')}
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                </FormatBtn>
                <span className="mx-1 h-4 w-px bg-slate-200" />
                <FormatBtn
                  title="Align Left"
                  onClick={() => quillRef.current?.getEditor()?.format('align', 'left')}
                >
                  <AlignLeft className="h-3.5 w-3.5" />
                </FormatBtn>
                <FormatBtn
                  title="Align Center"
                  onClick={() => quillRef.current?.getEditor()?.format('align', 'center')}
                >
                  <AlignCenter className="h-3.5 w-3.5" />
                </FormatBtn>
                <FormatBtn
                  title="Align Right"
                  onClick={() => quillRef.current?.getEditor()?.format('align', 'right')}
                >
                  <AlignRight className="h-3.5 w-3.5" />
                </FormatBtn>
              </div>
            ) : (
              <div />
            )}

            {activeGroup.category === 'EOD' && (
              <button
                type="button"
                onClick={onInsertEodTemplate}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 transition hover:bg-teal-100"
              >
                <Zap className="h-3 w-3" />
                <span>Insert EOD Template</span>
              </button>
            )}
          </div>
        )}

        {/* Main Input Box */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 transition focus-within:border-teal-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-600/10">
          <ReactQuill
            ref={quillRef}
            theme="snow"
            value={value}
            onChange={onChange}
            onChangeSelection={(range) => {
              if (range) lastSelectionIndexRef.current = range.index;
            }}
            placeholder={
              activeGroup.category === 'Notice'
                ? 'Publish an official notice...'
                : `Message #${activeGroup.name}... (Shift+Enter for newline)`
            }
            modules={{
              toolbar: false,
              keyboard: {
                bindings: {
                  handleEnter: {
                    key: 13,
                    shiftKey: false,
                    handler: (_range: unknown, context: any) => {
                      context.quill.history.cutoff();
                      onSend({ preventDefault: () => {} } as React.FormEvent);
                      return false;
                    },
                  },
                  handleShiftEnter: {
                    key: 13,
                    shiftKey: true,
                    handler: (range: any, context: any) => {
                      const quill = context.quill;
                      const index = range.index;
                      quill.insertText(index, '\n');
                      quill.setSelection(index + 1, 'silent');
                      return false;
                    },
                  },
                },
              },
            }}
            className="ql-container-custom"
          />

          {/* Bottom Composer Action Bar */}
          <div className="flex items-center justify-between border-t border-slate-200/60 px-2.5 py-1.5">
            <div className="flex items-center gap-1">
              <EmojiPicker
                open={emojiOpen}
                onOpenChange={(nextOpen) => {
                  if (nextOpen) rememberSelection();
                  setEmojiOpen(nextOpen);
                }}
                align="start"
                side="top"
                onSelect={handleInsertEmoji}
                trigger={
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      rememberSelection();
                    }}
                    className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${
                      emojiOpen
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
                    }`}
                    title="Insert emoji"
                    aria-label="Insert emoji"
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                }
              />

              <button
                type="button"
                onClick={() => setShowFormatting((prev) => !prev)}
                className={`flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold transition ${
                  showFormatting
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
                title="Toggle formatting toolbar"
                aria-label="Toggle formatting toolbar"
              >
                <Type className="h-3.5 w-3.5" />
                <span className="hidden text-[11px] sm:inline">Format</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={!hasContent}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-teal-800 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send message"
            >
              <span>Send</span>
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function FormatBtn({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseDown={(event) => event.preventDefault()}
      title={title}
      className="cursor-pointer rounded p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900"
    >
      {children}
    </button>
  );
}
