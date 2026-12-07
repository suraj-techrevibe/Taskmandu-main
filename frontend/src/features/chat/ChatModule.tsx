import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Hash, Lock, MessageSquare, UserPlus, Users } from 'lucide-react';
import ReactQuill from 'react-quill-new';
import { TooltipProvider } from '@/src/components/ui/tooltip';
import { Employee, Role } from '../../types';
import * as chatApi from '../../services/chat';
import { mapChatMessage } from '../../services/chat';
import type { ChatGroupDoc, ChatMessageDoc, ChatReactionGroup } from '../../services/chat';
import { confirmDialog } from '../../services/confirm';
import { createChatSocket } from '../../services/chatSocket';
import { CHAT_UNREAD_STORAGE_KEY, getStoredChatUnreadCount } from '../../services/chatUnread';
import ChatChannelSidebar from './ChatChannelSidebar';
import ChatMessageItem from './ChatMessageItem';
import ChatComposer from './ChatComposer';
import { CreateGroupModal, InviteMembersModal } from './ChatModals';
import { stripChatHtml } from './emojiCatalog';

type ChatGroup = ChatGroupDoc;
type ChatMessage = ChatMessageDoc;

interface ChatModuleProps {
  employees: Employee[];
  currentRole: Role;
  currentUserId: string;
  currentUserName: string;
}

const GROUPING_WINDOW_MS = 5 * 60 * 1000;

function getCalendarKey(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatDateDivider(iso: string): string {
  const target = new Date(iso);
  const now = new Date();
  const todayKey = getCalendarKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getCalendarKey(yesterday.toISOString());
  const targetKey = getCalendarKey(iso);

  if (targetKey === todayKey) return 'Today';
  if (targetKey === yesterdayKey) return 'Yesterday';
  return target.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(target.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

function plainTextToHtml(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      const escaped = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<p>${escaped || '<br>'}</p>`;
    })
    .join('');
}

function applyOptimisticReaction(
  reactions: ChatReactionGroup[] | undefined,
  emoji: string,
  userId: string,
  userName: string,
): ChatReactionGroup[] {
  const current = (reactions ?? []).map((r) => ({ emoji: r.emoji, users: [...r.users] }));
  const existingIdx = current.findIndex((r) => r.emoji === emoji);

  if (existingIdx >= 0) {
    const entry = current[existingIdx];
    const hasReacted = entry.users.some((u) => u.userId === userId);
    if (hasReacted) {
      entry.users = entry.users.filter((u) => u.userId !== userId);
      if (entry.users.length === 0) current.splice(existingIdx, 1);
    } else {
      entry.users.push({ userId, name: userName });
    }
  } else {
    current.push({ emoji, users: [{ userId, name: userName }] });
  }
  return current;
}

export default function ChatModule({
  employees,
  currentRole,
  currentUserId,
  currentUserName,
}: ChatModuleProps) {
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string>('');
  const [newMessageText, setNewMessageText] = useState('');
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // Inline edit state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  // Create Group form states
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<ChatGroup['category']>('General');
  const [newGroupMembers, setNewGroupMembers] = useState<string[]>([]);
  const [newGroupLocked, setNewGroupLocked] = useState(false);

  // Invite members state
  const [inviteEmployeeIds, setInviteEmployeeIds] = useState<string[]>([]);

  // Realtime presence + unread tracking
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const unreadStorageKey = `${CHAT_UNREAD_STORAGE_KEY}:${currentUserId}`;
  const [unread, setUnread] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(unreadStorageKey) ?? '{}') as Record<string, number>;
    } catch {
      return {};
    }
  });

  const messageEndRef = useRef<HTMLDivElement>(null);
  const messageNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const highlightTimerRef = useRef<number | null>(null);
  const activeGroupRef = useRef(activeGroupId);
  const quillRef = useRef<ReactQuill>(null);
  activeGroupRef.current = activeGroupId;

  const setMessageNode = useCallback((messageId: string, el: HTMLDivElement | null) => {
    if (el) messageNodesRef.current.set(messageId, el);
    else messageNodesRef.current.delete(messageId);
  }, []);

  // Load groups + messages
  useEffect(() => {
    chatApi
      .listGroups()
      .then(async (remoteGroups) => {
        if (remoteGroups.length === 0) return;
        const msgsByGroup = await Promise.all(
          remoteGroups.map((g) => chatApi.listMessages(g.id).catch(() => [])),
        );
        const all = msgsByGroup.flat();
        const deduped = Array.from(new Map(all.map((m) => [m.id, m])).values());
        setMessages(deduped);
        setGroups(remoteGroups);
        setActiveGroupId((prev) => prev || remoteGroups[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!currentUserId) return;
    chatApi
      .getUnreadCounts()
      .then((counts) => setUnread(counts))
      .catch(() => {});
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem(unreadStorageKey, JSON.stringify(unread));
    window.dispatchEvent(
      new CustomEvent('taskmandu:chat-unread', {
        detail: { count: getStoredChatUnreadCount(currentUserId) },
      }),
    );
  }, [unread, unreadStorageKey, currentUserId]);

  const addMessage = useCallback((msg: ChatMessage, groupId?: string) => {
    const targetGroupId = groupId ?? msg.groupId;
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      const cleaned = prev.filter(
        (m) =>
          !(
            m.id.startsWith('temp-') &&
            m.groupId === targetGroupId &&
            m.senderId === msg.senderId &&
            m.text === msg.text
          ),
      );
      return [...cleaned, msg];
    });
  }, []);

  const handleRealtimeMessage = useCallback(
    (msg: ChatMessage, groupId: string) => {
      const targetGroupId = groupId || msg.groupId;
      addMessage(msg, targetGroupId);
      if (msg.senderId !== currentUserId && targetGroupId !== activeGroupRef.current) {
        setUnread((prev) => ({ ...prev, [targetGroupId]: (prev[targetGroupId] ?? 0) + 1 }));
      }
    },
    [addMessage, currentUserId],
  );

  // Realtime WebSocket subscription
  useEffect(() => {
    if (!currentUserId) return;
    const socket = createChatSocket(
      (evt) => {
        if (evt.event === 'message:new' && evt.data) {
          const data = evt.data as { groupId: string; message: Record<string, any> };
          handleRealtimeMessage(mapChatMessage(data.message), data.groupId);
        } else if (evt.event === 'message:edited' && evt.data) {
          const data = evt.data as { groupId: string; message: Record<string, any> };
          const edited = mapChatMessage(data.message);
          setMessages((prev) => prev.map((m) => (m.id === edited.id ? edited : m)));
        } else if (evt.event === 'message:deleted' && evt.data) {
          const data = evt.data as { groupId: string; messageId: string };
          setMessages((prev) => prev.filter((m) => m.id !== data.messageId));
        } else if (evt.event === 'message:reaction' && evt.data) {
          const data = evt.data as {
            groupId: string;
            messageId: string;
            reactions: ChatReactionGroup[];
          };
          setMessages((prev) =>
            prev.map((m) =>
              m.id === data.messageId ? { ...m, reactions: data.reactions ?? [] } : m,
            ),
          );
        }
      },
      (connected) => setIsSocketConnected(connected),
    );
    return () => socket.close();
  }, [currentUserId, handleRealtimeMessage]);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messageEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom('auto');
  }, [activeGroupId]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const activeGroup = groups.find((g) => g.id === activeGroupId) || groups[0];
  const isAdminRole =
    currentRole === 'Super Admin' ||
    currentRole === 'HR' ||
    currentRole === 'Manager' ||
    currentRole === 'Team Lead';

  const canPost = useMemo(() => {
    if (!activeGroup) return false;
    return activeGroup.isLocked ? isAdminRole : true;
  }, [activeGroup, isAdminRole]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;

    const quill = quillRef.current?.getEditor();
    const html = quill?.root.innerHTML || '';
    const plain = stripChatHtml(html);

    if (!plain) return;

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const replySnapshot = replyingTo
      ? {
          messageId: replyingTo.id,
          senderId: replyingTo.senderId,
          senderName: replyingTo.senderName,
          textPreview: stripChatHtml(replyingTo.text).slice(0, 200) || '(message)',
        }
      : null;

    const optimistic: ChatMessage = {
      id: tempId,
      groupId: activeGroup.id,
      senderName: currentUserName,
      senderRole: currentRole,
      senderId: currentUserId,
      text: html,
      replyTo: replySnapshot,
      reactions: [],
      createdAt: new Date().toISOString(),
      isNotice: activeGroup.category === 'Notice',
    };

    const replyTargetId = replyingTo?.id;
    setMessages((prev) => [...prev, optimistic]);
    setReplyingTo(null);
    quill?.setContents([]);
    setNewMessageText('');
    scrollToBottom();

    chatApi
      .sendMessage(activeGroup.id, html, replyTargetId)
      .then((saved) => addMessage(saved, activeGroup.id))
      .catch(() => {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
      });
  };

  const handleReply = (msg: ChatMessage) => {
    setReplyingTo(msg);
    window.requestAnimationFrame(() => quillRef.current?.getEditor()?.focus());
  };

  const handleJumpToMessage = (messageId: string) => {
    const node = messageNodesRef.current.get(messageId);
    if (!node) return;
    node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMessageId(messageId);
    if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedMessageId(null);
    }, 1600);
  };

  const handleToggleReaction = (messageId: string, emoji: string) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target || target.id.startsWith('temp-')) return;

    const previousReactions = target.reactions ?? [];
    const nextReactions = applyOptimisticReaction(
      previousReactions,
      emoji,
      currentUserId,
      currentUserName,
    );

    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, reactions: nextReactions } : m)),
    );

    chatApi
      .toggleMessageReaction(messageId, emoji)
      .then((updated) => {
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      })
      .catch(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, reactions: previousReactions } : m)),
        );
      });
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setEditingMessageId(msg.id);
    setEditingText(stripChatHtml(msg.text));
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditingText('');
  };

  const handleSaveEdit = () => {
    if (!editingMessageId || !editingText.trim()) return;
    const html = plainTextToHtml(editingText.trim());
    const targetId = editingMessageId;
    setMessages((prev) =>
      prev.map((m) => (m.id === targetId ? { ...m, text: html, isEdited: true } : m)),
    );
    chatApi.editMessage(targetId, html).catch(() => {});
    handleCancelEdit();
  };

  const handleDeleteMessage = async (msgId: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete this message?',
      description: 'The message will be removed from this group. This action cannot be undone.',
      confirmLabel: 'Delete message',
      tone: 'danger',
    });
    if (!confirmed) return;

    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    chatApi.deleteMessage(msgId).catch(() => {});
  };

  const handleInsertEODTemplate = () => {
    const template =
      '<p><strong>EOD Update:</strong></p><ol><li><strong>Done today:</strong><br></li><li><strong>Goals for tomorrow:</strong><br></li><li><strong>Blockers:</strong> None.</li></ol>';
    const quill = quillRef.current?.getEditor();
    if (quill) {
      quill.clipboard.dangerouslyPasteHTML(template);
      (quill as any).history.cutoff();
    }
    setNewMessageText(template);
  };

  const resetCreateForm = () => {
    setNewGroupName('');
    setNewGroupDesc('');
    setNewGroupCategory('General');
    setNewGroupMembers([]);
    setNewGroupLocked(false);
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const members = newGroupMembers.length === 0 ? ['all'] : [...newGroupMembers, currentUserId];
    const newGroup: ChatGroup = {
      id: `group-${Date.now()}`,
      name: newGroupName.trim(),
      description: newGroupDesc.trim() || 'Custom workspace discussion channel.',
      category: newGroupCategory,
      memberIds: members,
      createdBy: currentUserName,
      createdAt: new Date().toISOString(),
      isLocked: newGroupLocked,
    };

    setGroups((prev) => [...prev, newGroup]);
    setActiveGroupId(newGroup.id);
    setReplyingTo(null);
    resetCreateForm();
    setIsCreateModalOpen(false);

    chatApi
      .createGroup({
        name: newGroup.name,
        description: newGroup.description,
        category: newGroup.category,
        memberIds: newGroup.memberIds,
        isLocked: newGroup.isLocked,
      })
      .then((created) => {
        setGroups((prev) => prev.map((g) => (g.id === newGroup.id ? created : g)));
        setMessages((prev) =>
          prev.map((m) => (m.groupId === newGroup.id ? { ...m, groupId: created.id } : m)),
        );
        setActiveGroupId(created.id);
      })
      .catch(() => {});

    const sysMsg: ChatMessage = {
      id: `msg-sys-${Date.now()}`,
      groupId: newGroup.id,
      senderName: 'System Automation',
      senderRole: 'System',
      senderId: 'system',
      text: `Group chat "${newGroup.name}" created by ${currentUserName}.`,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, sysMsg]);
  };

  const handleInviteMembers = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || inviteEmployeeIds.length === 0) return;

    const currentMems = activeGroup.memberIds.includes('all') ? [] : activeGroup.memberIds;
    const updatedMems = Array.from(new Set([...currentMems, ...inviteEmployeeIds]));

    setGroups((prev) =>
      prev.map((g) => (g.id === activeGroup.id ? { ...g, memberIds: updatedMems } : g)),
    );
    chatApi.updateGroup(activeGroup.id, { memberIds: updatedMems }).catch(() => {});

    const names = inviteEmployeeIds
      .map((id) => {
        const emp = employees.find((item) => item.id === id);
        return emp ? `${emp.firstName} ${emp.lastName}` : id;
      })
      .join(', ');

    const sysMsg: ChatMessage = {
      id: `msg-sys-${Date.now()}`,
      groupId: activeGroup.id,
      senderName: 'System Automation',
      senderRole: 'System',
      senderId: 'system',
      text: `${currentUserName} invited ${names} to join this channel.`,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, sysMsg]);
    setInviteEmployeeIds([]);
    setIsInviteModalOpen(false);
  };

  const visibleGroups = groups.filter(
    (g) => g.memberIds.includes('all') || g.memberIds.includes(currentUserId),
  );

  const lastMsgByGroup = useMemo(() => {
    const map: Record<string, ChatMessage> = {};
    for (const m of messages) {
      if (
        !map[m.groupId] ||
        new Date(m.createdAt).getTime() > new Date(map[m.groupId].createdAt).getTime()
      ) {
        map[m.groupId] = m;
      }
    }
    return map;
  }, [messages]);

  const sortedVisibleGroups = useMemo(() => {
    return [...visibleGroups].sort((a, b) => {
      const ta = lastMsgByGroup[a.id]?.createdAt ?? a.createdAt ?? '';
      const tb = lastMsgByGroup[b.id]?.createdAt ?? b.createdAt ?? '';
      return new Date(tb).getTime() - new Date(ta).getTime();
    });
  }, [visibleGroups, lastMsgByGroup]);

  const activeMessages = useMemo(() => {
    return messages
      .filter((m) => m.groupId === activeGroupId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [messages, activeGroupId]);

  useEffect(() => {
    scrollToBottom('smooth');
  }, [activeMessages.length]);

  const handleSelectGroup = (id: string) => {
    setActiveGroupId(id);
    setReplyingTo(null);
    setEditingMessageId(null);
    setUnread((prev) => (prev[id] ? { ...prev, [id]: 0 } : prev));
    void chatApi.markGroupRead(id).catch(() => {});
  };

  return (
    <TooltipProvider delayDuration={180}>
      <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-white text-slate-800 lg:flex-row">
        <ChatChannelSidebar
          groups={sortedVisibleGroups}
          activeGroupId={activeGroupId}
          unread={unread}
          lastMsgByGroup={lastMsgByGroup}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          currentRole={currentRole}
          isSocketConnected={isSocketConnected}
          isAdminRole={isAdminRole}
          onSelectGroup={handleSelectGroup}
          onOpenCreateModal={() => {
            resetCreateForm();
            setIsCreateModalOpen(true);
          }}
        />

        {/* RIGHT COLUMN: Active Conversation */}
        <section
          className={`${
            activeGroupId ? 'flex' : 'hidden lg:flex'
          } h-full min-h-0 flex-1 flex-col bg-[#F9FAFC]`}
        >
          {activeGroup ? (
            <div className="flex min-h-0 flex-1 flex-col text-left">
              {/* Channel Header */}
              <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveGroupId('')}
                    className="-ml-1 cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
                    title="Back to channels"
                    aria-label="Back to channels"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800 ring-1 ring-teal-200/70">
                    {activeGroup.isLocked ? (
                      <Lock className="h-4 w-4" />
                    ) : (
                      <Hash className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-slate-950">
                        {activeGroup.name}
                      </h3>
                      {activeGroup.isLocked && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          Read Only
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {activeGroup.description || 'Workspace discussion channel'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {activeGroup.memberIds.includes('all')
                        ? 'All Roster'
                        : `${activeGroup.memberIds.length} Members`}
                    </span>
                  </span>

                  {isAdminRole && !activeGroup.memberIds.includes('all') && (
                    <button
                      type="button"
                      onClick={() => setIsInviteModalOpen(true)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                      title="Invite Members to Group"
                      aria-label="Invite Members to Group"
                    >
                      <UserPlus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </header>

              {/* Scrollable Message Stream */}
              <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                {activeMessages.length > 0 ? (
                  activeMessages.map((msg, idx) => {
                    const prev = idx > 0 ? activeMessages[idx - 1] : null;
                    const currentDay = getCalendarKey(msg.createdAt);
                    const prevDay = prev ? getCalendarKey(prev.createdAt) : null;
                    const dateDividerLabel =
                      currentDay !== prevDay ? formatDateDivider(msg.createdAt) : null;

                    const groupedWithPrev = Boolean(
                      prev &&
                        prev.senderId !== 'system' &&
                        msg.senderId !== 'system' &&
                        prev.senderId === msg.senderId &&
                        currentDay === prevDay &&
                        new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime() <=
                          GROUPING_WINDOW_MS,
                    );

                    return (
                      <ChatMessageItem
                        key={msg.id}
                        message={msg}
                        currentUserId={currentUserId}
                        isAdminRole={isAdminRole}
                        groupedWithPrev={groupedWithPrev}
                        dateDividerLabel={dateDividerLabel}
                        isHighlighted={highlightedMessageId === msg.id}
                        isEditing={editingMessageId === msg.id}
                        editingText={editingText}
                        onChangeEditingText={setEditingText}
                        onStartEdit={handleStartEdit}
                        onCancelEdit={handleCancelEdit}
                        onSaveEdit={handleSaveEdit}
                        onDelete={handleDeleteMessage}
                        onReply={handleReply}
                        onToggleReaction={handleToggleReaction}
                        onJumpToMessage={handleJumpToMessage}
                        setMessageNode={setMessageNode}
                      />
                    );
                  })
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-200/60">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">No messages yet</p>
                    <p className="mt-1 max-w-xs text-xs text-slate-500">
                      Start the conversation or drop an emoji below to kick things off.
                    </p>
                  </div>
                )}
                <div ref={messageEndRef} />
              </div>

              <ChatComposer
                activeGroup={activeGroup}
                canPost={canPost}
                value={newMessageText}
                onChange={setNewMessageText}
                quillRef={quillRef}
                replyingTo={replyingTo}
                onCancelReply={() => setReplyingTo(null)}
                onSend={handleSendMessage}
                onInsertEodTemplate={handleInsertEODTemplate}
              />
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-400">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <MessageSquare className="h-7 w-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Select a Channel</h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Pick a group channel from the sidebar to read messages, react with emojis, and reply.
              </p>
            </div>
          )}
        </section>

        <CreateGroupModal
          open={isCreateModalOpen}
          employees={employees}
          name={newGroupName}
          description={newGroupDesc}
          category={newGroupCategory}
          selectedMemberIds={newGroupMembers}
          isLocked={newGroupLocked}
          onChangeName={setNewGroupName}
          onChangeDescription={setNewGroupDesc}
          onChangeCategory={setNewGroupCategory}
          onToggleLocked={() => setNewGroupLocked((v) => !v)}
          onToggleMember={(id) =>
            setNewGroupMembers((prev) =>
              prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id],
            )
          }
          onClose={() => {
            resetCreateForm();
            setIsCreateModalOpen(false);
          }}
          onSubmit={handleCreateGroup}
        />

        <InviteMembersModal
          open={isInviteModalOpen}
          group={activeGroup}
          employees={employees}
          selectedIds={inviteEmployeeIds}
          onToggleSelect={(id) =>
            setInviteEmployeeIds((prev) =>
              prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id],
            )
          }
          onClose={() => setIsInviteModalOpen(false)}
          onSubmit={handleInviteMembers}
        />
      </div>
    </TooltipProvider>
  );
}
