import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Send, 
  Plus, 
  UserPlus, 
  Users, 
  Bell, 
  Volume2, 
  Check, 
  Lock, 
  Clock, 
  Hash, 
  X,
  FileText,
  AlertCircle,
  ShieldCheck,
  Zap,
  ArrowLeft
} from 'lucide-react';
import { Employee, Role } from '../../types';
import * as chatApi from '../../services/chat';
import type { ChatGroupDoc, ChatMessageDoc } from '../../services/chat';

type ChatGroup = ChatGroupDoc;
type ChatMessage = ChatMessageDoc;

interface ChatModuleProps {
  employees: Employee[];
  currentRole: Role;
  currentUserId: string; // e.g. 'emp-101' for Alex Rivera, 'admin' for Super Admin
  currentUserName: string;
}

const INITIAL_GROUPS: ChatGroup[] = [
  {
    id: 'group-notices',
    name: 'Notices & Announcements',
    description: 'Official corporate declarations, updates, and general notes.',
    category: 'Notice',
    memberIds: ['all'],
    createdBy: 'Super Admin',
    createdAt: '2026-07-01T08:00:00.000Z',
    isLocked: true // only admin roles can post
  },
  {
    id: 'group-eod',
    name: 'Daily EOD Reporting Group',
    description: 'Post your daily tasks updates and blockers before checking out.',
    category: 'EOD',
    memberIds: ['all'],
    createdBy: 'Manager',
    createdAt: '2026-07-02T09:00:00.000Z',
    isLocked: false
  },
  {
    id: 'group-general',
    name: 'General Watercooler',
    description: 'Casual chat, coffee discussions, and announcements.',
    category: 'General',
    memberIds: ['all'],
    createdBy: 'HR Admin',
    createdAt: '2026-07-03T10:00:00.000Z',
    isLocked: false
  }
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    groupId: 'group-notices',
    senderName: 'Super Admin',
    senderRole: 'Super Admin',
    senderId: 'admin',
    text: 'Welcome everyone to our updated Techmandu Workspace! Use this portal to track rosters, log check-ins, manage project tasks, and coordinate with your teammates in these group chats.',
    createdAt: '2026-07-08T09:00:00.000Z',
    isNotice: true
  },
  {
    id: 'msg-2',
    groupId: 'group-notices',
    senderName: 'Jessica Carter',
    senderRole: 'HR',
    senderId: 'emp-104',
    text: 'Friendly reminder to complete your daily check-out logs so that hours are calculated precisely for payroll.',
    createdAt: '2026-07-08T17:00:00.000Z',
    isNotice: true
  },
  {
    id: 'msg-3',
    groupId: 'group-eod',
    senderName: 'David Vance',
    senderRole: 'Manager',
    senderId: 'emp-103',
    text: 'Hey team, please write your EOD reports here. Formats should highlight: 1. Achieved today, 2. Targets for tomorrow, and 3. Blocker status.',
    createdAt: '2026-07-08T15:30:00.000Z'
  },
  {
    id: 'msg-4',
    groupId: 'group-eod',
    senderName: 'Michael Chang',
    senderRole: 'Team Lead',
    senderId: 'emp-105',
    text: 'EOD Update:\n1. Done: Reviewed and verified Clarissa’s onboarding docs.\n2. Next: Sync with system architecture team to review database composite index changes.\n3. Blockers: None.',
    createdAt: '2026-07-08T16:45:00.000Z'
  },
  {
    id: 'msg-5',
    groupId: 'group-general',
    senderName: 'Jessica Carter',
    senderRole: 'HR',
    senderId: 'emp-104',
    text: 'Who is up for a quick team coffee sync at 3 PM today? ☕',
    createdAt: '2026-07-08T11:00:00.000Z'
  },
  {
    id: 'msg-6',
    groupId: 'group-general',
    senderName: 'Alex Rivera',
    senderRole: 'Employee',
    senderId: 'emp-101',
    text: 'Count me in! I need a short break from compiling the database indexes.',
    createdAt: '2026-07-08T11:02:00.000Z'
  }
];

export default function ChatModule({ employees, currentRole, currentUserId, currentUserName }: ChatModuleProps) {
  // Persistence States
  const [groups, setGroups] = useState<ChatGroup[]>(() => {
    const saved = localStorage.getItem('wms_chat_groups');
    return saved ? JSON.parse(saved) : INITIAL_GROUPS;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('wms_chat_messages');
    return saved ? JSON.parse(saved) : INITIAL_MESSAGES;
  });

  const [activeGroupId, setActiveGroupId] = useState<string>(() => {
    const savedGroups = localStorage.getItem('wms_chat_groups');
    const parsed: ChatGroup[] = savedGroups ? JSON.parse(savedGroups) : INITIAL_GROUPS;
    return parsed.length > 0 ? parsed[0].id : 'group-notices';
  });

  const [newMessageText, setNewMessageText] = useState('');
  
  // Modals & Panels states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  
  // Create Group Form States
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<ChatGroup['category']>('General');
  const [newGroupMembers, setNewGroupMembers] = useState<string[]>([]);
  const [newGroupLocked, setNewGroupLocked] = useState(false);

  // Invite Form States
  const [inviteEmployeeIds, setInviteEmployeeIds] = useState<string[]>([]);

  const messageEndRef = useRef<HTMLDivElement>(null);

  // Sync to Storage
  useEffect(() => {
    localStorage.setItem('wms_chat_groups', JSON.stringify(groups));
  }, [groups]);

  useEffect(() => {
    localStorage.setItem('wms_chat_messages', JSON.stringify(messages));
    scrollToBottom();
  }, [messages]);

  // Load real group + message data from the backend when reachable
  useEffect(() => {
    chatApi.listGroups()
      .then(async (remoteGroups) => {
        if (remoteGroups.length === 0) return;
        const msgsByGroup = await Promise.all(remoteGroups.map(g => chatApi.listMessages(g.id).catch(() => [])));
        setMessages(msgsByGroup.flat());
        setGroups(remoteGroups);
        setActiveGroupId(remoteGroups[0].id);
      })
      .catch(() => {});
  }, []);

  // Scroll message pane to bottom
  const scrollToBottom = () => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeGroupId]);

  const activeGroup = groups.find(g => g.id === activeGroupId) || groups[0];

  const isAdminRole = currentRole === 'Super Admin' || currentRole === 'HR' || currentRole === 'Manager' || currentRole === 'Team Lead';

  // Check if current user is authorized to send message
  const canPostMessage = () => {
    if (!activeGroup) return false;
    if (activeGroup.isLocked) {
      return isAdminRole;
    }
    return true;
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activeGroup) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      groupId: activeGroup.id,
      senderName: currentUserName,
      senderRole: currentRole,
      senderId: currentUserId,
      text: newMessageText,
      createdAt: new Date().toISOString(),
      isNotice: activeGroup.category === 'Notice'
    };

    const updatedMessages = [...messages, newMsg];
    setMessages(updatedMessages);
    setNewMessageText('');

    chatApi.sendMessage(activeGroup.id, newMessageText)
      .then(saved => setMessages(prev => prev.map(m => m.id === newMsg.id ? saved : m)))
      .catch(() => {});

    // Trigger an automatic simulated response to keep the dashboard interactive
    setTimeout(() => {
      triggerSimulatedResponse(activeGroup.id, newMessageText);
    }, 1500);
  };

  // Automated reply simulation
  const triggerSimulatedResponse = (groupId: string, userText: string) => {
    let replyText = '';
    let replySender = 'David Vance';
    let replyRole = 'Manager';
    let replyId = 'emp-103';

    const cleanText = userText.toLowerCase();

    if (groupId === 'group-eod') {
      replyText = `Great report! Thanks for putting together your update. Let's make sure we address any blockers first thing tomorrow morning.`;
    } else if (cleanText.includes('hello') || cleanText.includes('hi ')) {
      replySender = 'Sarah Jenkins';
      replyRole = 'Manager';
      replyId = 'emp-102';
      replyText = `Hi there! Hope you are having a productive day in the workspace. Let me know if you need any operational resources.`;
    } else if (cleanText.includes('coffee') || cleanText.includes('lunch') || cleanText.includes('break')) {
      replySender = 'Liam O\'Connor';
      replyRole = 'Employee';
      replyId = 'emp-106';
      replyText = `Count me in too! I'll meet you guys in the main cafeteria breakroom in 5 minutes.`;
    } else {
      replyText = `Acknowledged. I'll make sure to note this on the master roster and update our tracking documents accordingly.`;
    }

    const automatedMsg: ChatMessage = {
      id: `msg-auto-${Date.now()}`,
      groupId,
      senderName: replySender,
      senderRole: replyRole,
      senderId: replyId,
      text: replyText,
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, automatedMsg]);
  };

  // EOD Template trigger
  const handleInsertEODTemplate = () => {
    const template = `EOD Update:
1. Done today: 
- 
2. Goals for tomorrow:
- 
3. Blockers: None.`;
    setNewMessageText(template);
  };

  // Create group handler
  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    // Build the member list
    const members = newGroupMembers.length === 0 ? ['all'] : [...newGroupMembers, currentUserId];

    const newGroup: ChatGroup = {
      id: `group-${Date.now()}`,
      name: newGroupName,
      description: newGroupDesc || 'Custom workspace discussion channel.',
      category: newGroupCategory,
      memberIds: members,
      createdBy: currentUserName,
      createdAt: new Date().toISOString(),
      isLocked: newGroupLocked
    };

    setGroups(prev => [...prev, newGroup]);
    setActiveGroupId(newGroup.id);
    
    // Clear forms
    setNewGroupName('');
    setNewGroupDesc('');
    setNewGroupCategory('General');
    setNewGroupMembers([]);
    setNewGroupLocked(false);
    setIsCreateModalOpen(false);

    chatApi.createGroup({
      name: newGroup.name,
      description: newGroup.description,
      category: newGroup.category,
      memberIds: newGroup.memberIds,
      isLocked: newGroup.isLocked,
    })
      .then(created => {
        setGroups(prev => prev.map(g => g.id === newGroup.id ? created : g));
        setMessages(prev => prev.map(m => m.groupId === newGroup.id ? { ...m, groupId: created.id } : m));
        setActiveGroupId(created.id);
      })
      .catch(() => {});

    // Initial systems message inside group
    const sysMsg: ChatMessage = {
      id: `msg-sys-${Date.now()}`,
      groupId: newGroup.id,
      senderName: 'System Automation',
      senderRole: 'System',
      senderId: 'system',
      text: `Group chat "${newGroup.name}" created by ${currentUserName}. Description: ${newGroup.description}`,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, sysMsg]);
  };

  // Invite user handler
  const handleInviteMembers = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || inviteEmployeeIds.length === 0) return;

    const currentMems = activeGroup.memberIds.includes('all') ? [] : activeGroup.memberIds;
    const updatedMems = Array.from(new Set([...currentMems, ...inviteEmployeeIds]));

    setGroups(prev => prev.map(g => {
      if (g.id === activeGroup.id) {
        return {
          ...g,
          memberIds: updatedMems
        };
      }
      return g;
    }));

    chatApi.updateGroup(activeGroup.id, { memberIds: updatedMems }).catch(() => {});

    // System log message
    const names = inviteEmployeeIds.map(id => {
      const emp = employees.find(e => e.id === id);
      return emp ? `${emp.firstName} ${emp.lastName}` : id;
    }).join(', ');

    const sysMsg: ChatMessage = {
      id: `msg-sys-${Date.now()}`,
      groupId: activeGroup.id,
      senderName: 'System Automation',
      senderRole: 'System',
      senderId: 'system',
      text: `${currentUserName} invited [ ${names} ] to join this channel.`,
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, sysMsg]);
    setInviteEmployeeIds([]);
    setIsInviteModalOpen(false);
  };

  const handleToggleMemberSelection = (id: string) => {
    setNewGroupMembers(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const handleToggleInviteSelection = (id: string) => {
    setInviteEmployeeIds(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  // Filter groups visible to the current user
  const visibleGroups = groups.filter(g => {
    if (g.memberIds.includes('all')) return true;
    return g.memberIds.includes(currentUserId);
  });

  // Filter messages for current selected group
  const activeMessages = messages.filter(m => m.groupId === activeGroupId);

  const getCategoryColor = (cat: ChatGroup['category']) => {
    switch (cat) {
      case 'Notice': return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'EOD': return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'Project': return 'bg-purple-50 text-purple-800 border-purple-200';
      default: return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-xs h-[70vh] lg:h-[calc(100vh-10rem)] min-h-[540px] flex flex-col lg:flex-row overflow-hidden text-slate-800 animate-fadeIn">
      
      {/* LEFT COLUMN: Channels / Group chats list */}
      <div className={`${activeGroupId ? 'hidden lg:flex' : 'flex'} w-full lg:w-72 h-full border-r border-slate-100/90 bg-slate-50/50 flex-col shrink-0`}>
        
        {/* Header with Invite/Create Operations */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center font-bold">
              <MessageSquare className="w-4 h-4" />
            </div>
            <span className="font-black text-sm tracking-tight text-slate-900 uppercase">Group Channels</span>
          </div>

          {/* Admin Create Chat Option */}
          {isAdminRole && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="p-1.5 bg-teal-800 hover:bg-teal-700 text-white rounded-lg transition shadow-xs flex items-center justify-center cursor-pointer"
              title="Create New Group Channel"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Channels Feed List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {visibleGroups.map(g => {
            const isSelected = activeGroupId === g.id;
            const lastMsg = messages.filter(m => m.groupId === g.id).slice(-1)[0];
            
            return (
              <button
                key={g.id}
                onClick={() => setActiveGroupId(g.id)}
                className={`w-full text-left p-3 rounded-xl transition border cursor-pointer flex flex-col gap-1.5 ${
                  isSelected 
                    ? 'bg-white border-slate-200 shadow-xs ring-1 ring-slate-100' 
                    : 'bg-transparent border-transparent hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-extrabold text-xs text-slate-900 truncate">
                    <span className="text-slate-400">#</span>
                    <span className="truncate">{g.name}</span>
                  </div>
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${getCategoryColor(g.category)}`}>
                    {g.category}
                  </span>
                </div>

                <p className="text-[10px] text-slate-500 font-semibold line-clamp-1 leading-relaxed">
                  {g.description}
                </p>

                {lastMsg && (
                  <div className="text-[10px] text-slate-400 font-medium truncate flex items-center gap-1 mt-0.5 border-t border-slate-100 pt-1.5">
                    <span className="font-bold text-slate-600 shrink-0">{lastMsg.senderName}:</span>
                    <span className="truncate">{lastMsg.text}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Active user identity display */}
        <div className="p-3 border-t border-slate-150 bg-white/80 backdrop-blur-xs flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="h-7 w-7 rounded-md bg-teal-50 text-teal-800 font-bold text-xs flex items-center justify-center">
              {currentUserName[0]}
            </div>
            <div className="truncate">
              <p className="font-black text-[10px] text-slate-900 leading-tight truncate">{currentUserName}</p>
              <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">{currentRole}</p>
            </div>
          </div>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse"></span>
        </div>

      </div>

      {/* RIGHT COLUMN: Active Chat Panel */}
      <div className={`${activeGroupId ? 'flex' : 'hidden lg:flex'} flex-1 flex-col h-full bg-white min-h-0`}>
        {activeGroup ? (
          <div className="flex-1 flex flex-col min-h-0 text-left">
            
            {/* 1. Header showing details & Invites */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/20 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setActiveGroupId('')}
                  className="lg:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer shrink-0"
                  title="Back to channels"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-xl text-slate-400 shrink-0">#</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-black text-sm text-slate-950 truncate leading-tight">{activeGroup.name}</h3>
                    {activeGroup.isLocked && (
                      <span className="p-0.5 bg-rose-50 text-rose-600 rounded" title="Read Only for Employees">
                        <Lock className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 font-semibold truncate leading-relaxed">
                    {activeGroup.description}
                  </p>
                </div>
              </div>

              {/* Action Buttons: Manage / Invite members */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[9px] font-black text-slate-400 flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-md">
                  <Users className="w-3 h-3" />
                  <span>
                    {activeGroup.memberIds.includes('all') ? 'All Roster' : `${activeGroup.memberIds.length} Members`}
                  </span>
                </span>

                {/* Admins can Invite members directly */}
                {isAdminRole && !activeGroup.memberIds.includes('all') && (
                  <button
                    onClick={() => setIsInviteModalOpen(true)}
                    className="p-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-lg transition cursor-pointer"
                    title="Invite Members to Group"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. Messages list */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/20">
              {activeMessages.length > 0 ? (
                activeMessages.map(msg => {
                  const isSystem = msg.senderId === 'system';
                  const isMe = msg.senderId === currentUserId;
                  const initials = msg.senderName.split(' ').map(n => n[0]).join('');

                  if (isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center my-2 animate-fadeIn">
                        <div className="bg-slate-100 text-slate-500 text-[10px] px-3.5 py-1 rounded-full border border-slate-200/50 font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-3 h-3 text-slate-400" />
                          <span>{msg.text}</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div 
                      key={msg.id} 
                      className={`flex gap-3 max-w-xl animate-fadeIn ${
                        isMe ? 'ml-auto flex-row-reverse text-right' : 'mr-auto text-left'
                      }`}
                    >
                      {/* Avatar */}
                      <div className={`h-8 w-8 shrink-0 rounded-xl flex items-center justify-center text-xs font-bold ring-1 ${
                        isMe 
                          ? 'bg-teal-800 text-white ring-teal-900/10' 
                          : 'bg-indigo-50 text-indigo-800 ring-indigo-100'
                      }`}>
                        {initials}
                      </div>

                      <div className="space-y-1">
                        {/* Name & Role & time */}
                        <div className={`flex items-baseline gap-2 text-[10px] ${isMe ? 'flex-row-reverse' : ''}`}>
                          <span className="font-black text-slate-900">{msg.senderName}</span>
                          <span className="text-[8px] font-black uppercase text-teal-700 bg-teal-50 px-1 py-0.2 rounded">
                            {msg.senderRole}
                          </span>
                          <span className="text-slate-400 font-medium text-[8px]">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {/* Content text */}
                        <div className={`text-xs p-3 rounded-2xl whitespace-pre-line border leading-relaxed font-medium ${
                          isMe 
                            ? 'bg-teal-50 border-teal-100 text-slate-900 rounded-tr-none' 
                            : msg.isNotice 
                              ? 'bg-rose-50 border-rose-100 text-slate-900 rounded-tl-none ring-1 ring-rose-200/20'
                              : 'bg-white border-slate-150 text-slate-800 rounded-tl-none'
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
                  <p className="text-xs font-black uppercase tracking-widest text-slate-500">No Messages Yet</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mt-1">
                    Send a message to kick off the channel discussion. A simulated team member will jump in!
                  </p>
                </div>
              )}
              <div ref={messageEndRef} />
            </div>

            {/* 3. Compose box */}
            <div className="p-4 border-t border-slate-100 bg-white shrink-0">
              {canPostMessage() ? (
                <form onSubmit={handleSendMessage} className="space-y-2.5">
                  
                  {/* Action row with EOD report helper template */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Always adhere to channel rules.</span>
                    </div>

                    {/* EOD Helper trigger */}
                    {activeGroup.category === 'EOD' && (
                      <button
                        type="button"
                        onClick={handleInsertEODTemplate}
                        className="text-[10px] font-black text-teal-850 hover:text-teal-700 bg-teal-50 hover:bg-teal-100/80 border border-teal-100 px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1"
                      >
                        <Zap className="w-3 h-3 text-teal-800" />
                        <span>Insert EOD Template</span>
                      </button>
                    )}
                  </div>

                  {/* Input form element */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder={
                        activeGroup.category === 'Notice' 
                          ? 'Publish an official notice...' 
                          : 'Type your message...'
                      }
                      value={newMessageText}
                      onChange={(e) => setNewMessageText(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-150 pl-4 pr-12 py-3 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-700 focus:border-teal-700"
                    />

                    <button
                      type="submit"
                      disabled={!newMessageText.trim()}
                      className="p-3 bg-teal-800 hover:bg-teal-700 text-white rounded-xl transition shadow-md shadow-teal-900/10 flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>

                </form>
              ) : (
                <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-3.5 text-center text-rose-700 text-xs font-bold flex items-center justify-center gap-2">
                  <Lock className="w-4 h-4" />
                  <span>Only administrators and team leads are permitted to post notices in this channel.</span>
                </div>
              )}
            </div>

          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <MessageSquare className="w-12 h-12 text-slate-300 mb-3" />
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Select a Chat</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xs font-semibold">
              Select one of the corporate discussion groups from the channel column to view discussion histories.
            </p>
          </div>
        )}
      </div>

      {/* CREATE NEW CHANNEL DIALOG MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-md w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-teal-800" />
                <span>Create Group Channel</span>
              </h3>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="p-5 space-y-4">
              
              {/* Channel Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Channel Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. daily-eod-reporting"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description</label>
                <input
                  type="text"
                  placeholder="What is this discussion about?"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              {/* Category & Locks */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Category</label>
                  <select
                    value={newGroupCategory}
                    onChange={(e) => setNewGroupCategory(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="General">General</option>
                    <option value="EOD">Daily EOD</option>
                    <option value="Notice">Notice Panel</option>
                    <option value="Project">Project Scoped</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Posting Privileges</label>
                  <button
                    type="button"
                    onClick={() => setNewGroupLocked(!newGroupLocked)}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      newGroupLocked 
                        ? 'bg-rose-50 border-rose-200 text-rose-800' 
                        : 'bg-slate-50 border-slate-150 text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{newGroupLocked ? 'Admins Only' : 'Everyone'}</span>
                  </button>
                </div>
              </div>

              {/* Member checklist (Invitation) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Invite Staff Members</label>
                <div className="max-h-36 overflow-y-auto border border-slate-100 rounded-xl p-2.5 bg-slate-50/50 space-y-1">
                  {employees.map(emp => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => handleToggleMemberSelection(emp.id)}
                      className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                        newGroupMembers.includes(emp.id) 
                          ? 'bg-teal-50 text-teal-900' 
                          : 'hover:bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span>{emp.firstName} {emp.lastName} ({emp.designation})</span>
                      {newGroupMembers.includes(emp.id) && <Check className="w-3.5 h-3.5 text-teal-800" />}
                    </button>
                  ))}
                </div>
                <p className="text-[9px] text-slate-400 font-semibold leading-relaxed">
                  Leave empty to create a public channel accessible to the entire company.
                </p>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Create Group
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* INVITE NEW MEMBERS TO EXISTING CHANNEL MODAL */}
      {isInviteModalOpen && activeGroup && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-sm w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-teal-800" />
                <span>Invite to {activeGroup.name}</span>
              </h3>
              <button 
                onClick={() => setIsInviteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInviteMembers} className="p-5 space-y-4">
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Select Colleagues</label>
                <div className="max-h-56 overflow-y-auto border border-slate-100 rounded-xl p-2.5 bg-slate-50/50 space-y-1">
                  {employees
                    .filter(emp => !activeGroup.memberIds.includes(emp.id))
                    .map(emp => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => handleToggleInviteSelection(emp.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                          inviteEmployeeIds.includes(emp.id) 
                            ? 'bg-teal-50 text-teal-900 font-extrabold' 
                            : 'hover:bg-slate-100 text-slate-600'
                        }`}
                      >
                        <span>{emp.firstName} {emp.lastName} ({emp.department})</span>
                        {inviteEmployeeIds.includes(emp.id) && <Check className="w-3.5 h-3.5 text-teal-800" />}
                      </button>
                    ))}

                  {employees.filter(emp => !activeGroup.memberIds.includes(emp.id)).length === 0 && (
                    <div className="p-6 text-center text-slate-400 text-xs">
                      All employees are already members of this channel!
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteEmployeeIds.length === 0}
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  Send Invitation
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
