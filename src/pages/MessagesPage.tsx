import { useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { apiRequest, API_BASE_URL } from '../lib/api';
import { Send, Search, MessageSquare, Check, CheckCheck, X, ShieldBan, Trash2, ArchiveRestore } from 'lucide-react';

const SOCKET_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

type ChatUser = {
  _id: string;
  fullName: string;
  email: string;
  role: 'job_seeker' | 'recruiter' | 'admin';
  avatarUrl?: string;
};

type Conversation = {
  _id: string;
  participantOne: ChatUser;
  participantTwo: ChatUser;
  lastMessageAt: string;
  blockedBy?: string | ChatUser | null;
  archivedBy?: string[];
};

type ChatMessage = {
  _id: string;
  conversationId: string;
  senderId: ChatUser | string;
  content: string;
  createdAt: string;
  isRead: boolean;
};

export default function MessagesPage() {
  const { profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [showUserPicker, setShowUserPicker] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Array<{ id: string; text: string }>>([]);
  const [actionLoading, setActionLoading] = useState<'block' | 'delete' | 'archive' | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const myId = profile?.id;

  const getOtherUser = (conversation: Conversation) => {
    if (!myId) return conversation.participantOne;
    return conversation.participantOne?._id === myId ? conversation.participantTwo : conversation.participantOne;
  };

  const initials = (name?: string) => {
    if (!name) return 'U';
    const bits = name.trim().split(/\s+/).slice(0, 2);
    return bits.map((b) => b[0]?.toUpperCase() || '').join('') || 'U';
  };

  const filteredConversations = useMemo(() => {
    const value = query.toLowerCase().trim();
    if (!value) return conversations;
    return conversations.filter((conversation) => {
      const other = getOtherUser(conversation);
      return other?.fullName?.toLowerCase().includes(value) || other?.email?.toLowerCase().includes(value);
    });
  }, [conversations, query]);

  const loadConversations = async () => {
    if (!myId) return;
    const mode = showArchived ? '&archived=true' : '';
    const data = await apiRequest<Conversation[]>(`/messages/conversations?userId=${myId}${mode}`);
    setConversations(data);
    setSelectedConversation((prev) => {
      if (!prev) return prev;
      const refreshed = data.find((conversation) => conversation._id === prev._id);
      return refreshed || null;
    });
  };

  const loadMessages = async (conversationId: string) => {
    const data = await apiRequest<ChatMessage[]>(`/messages/conversations/${conversationId}`);
    setMessages(data);
    if (myId) {
      await apiRequest(`/messages/read/${conversationId}`, {
        method: 'PATCH',
        body: { userId: myId },
      });
      window.dispatchEvent(new Event('counts:refresh'));
    }
  };

  useEffect(() => {
    if (!profile?.id) return;

    const socket = io(SOCKET_BASE_URL, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.emit('join:user', profile.id);

    socket.on('message:new', (message: ChatMessage) => {
      if (selectedConversation?._id === message.conversationId) {
        setMessages((prev) => [...prev, message]);
        if (myId) {
          apiRequest(`/messages/read/${message.conversationId}`, {
            method: 'PATCH',
            body: { userId: myId },
          }).catch(() => undefined);
        }
      } else {
        setToasts((prev) => [
          { id: `${Date.now()}`, text: `New message: ${message.content || 'You received a message'}` },
          ...prev,
        ].slice(0, 3));
      }
      loadConversations();
    });

    socket.on('conversation:updated', () => {
      loadConversations();
    });

    socket.on('conversation:blocked', ({ conversationId, blockedBy }: { conversationId: string; blockedBy: string | null }) => {
      setConversations((prev) => prev.map((conversation) => (
        conversation._id === conversationId ? { ...conversation, blockedBy } : conversation
      )));
      setSelectedConversation((prev) => {
        if (!prev || prev._id !== conversationId) return prev;
        return { ...prev, blockedBy };
      });
    });

    socket.on('conversation:deleted', ({ conversationId }: { conversationId: string }) => {
      setConversations((prev) => prev.filter((conversation) => conversation._id !== conversationId));
      setSelectedConversation((prev) => (prev?._id === conversationId ? null : prev));
      setMessages((prev) => prev.filter((message) => message.conversationId !== conversationId));
    });

    socket.on('conversation:read', ({ conversationId }: { conversationId: string }) => {
      if (selectedConversation?._id === conversationId) {
        setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
      }
      window.dispatchEvent(new Event('counts:refresh'));
    });

    socket.on('presence:users', (userIds: string[]) => {
      setOnlineUserIds(userIds || []);
    });

    socket.on('notification:new', (payload: { type: string; message: string }) => {
      if (payload?.type === 'new_message') {
        setToasts((prev) => [
          { id: `${Date.now()}`, text: payload.message || 'New message received' },
          ...prev,
        ].slice(0, 3));
        window.dispatchEvent(new Event('counts:refresh'));
      }
    });

    socket.on('counts:refresh', () => {
      window.dispatchEvent(new Event('counts:refresh'));
    });

    return () => {
      socket.disconnect();
    };
  }, [profile?.id, selectedConversation?._id, showArchived]);

  useEffect(() => {
    const init = async () => {
      if (!myId) return;
      setLoading(true);
      await loadConversations();
      const allUsers = await apiRequest<ChatUser[]>('/auth/users');
      const allowedRoles = profile?.role === 'recruiter' ? ['job_seeker'] : ['recruiter'];
      setUsers(allUsers.filter((user) => user._id !== myId && allowedRoles.includes(user.role)));
      setLoading(false);
    };

    init();
  }, [myId, profile?.role, showArchived]);

  useEffect(() => {
    if (!selectedConversation || !socketRef.current) return;
    socketRef.current.emit('join:conversation', selectedConversation._id);
    loadMessages(selectedConversation._id);

    return () => {
      socketRef.current?.emit('leave:conversation', selectedConversation._id);
    };
  }, [selectedConversation?._id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [messages]);

  const sendMessage = async () => {
    if (!text.trim() || !selectedConversation || !myId) return;
    if (selectedConversation.blockedBy) return;
    const content = text.trim();
    setText('');
    await apiRequest(`/messages/conversations/${selectedConversation._id}`, {
      method: 'POST',
      body: {
        senderId: myId,
        content,
        messageType: 'text',
      },
    });
  };

  const startConversation = async (user: ChatUser) => {
    if (!myId) return;
    const conversation = await apiRequest<Conversation>('/messages/conversations', {
      method: 'POST',
      body: {
        participantOne: myId,
        participantTwo: user._id,
      },
    });
    setShowUserPicker(false);
    await loadConversations();
    setSelectedConversation(conversation);
  };

  const blockedById = selectedConversation?.blockedBy
    ? (typeof selectedConversation.blockedBy === 'string' ? selectedConversation.blockedBy : selectedConversation.blockedBy._id)
    : null;
  const isBlocked = !!blockedById;
  const blockedByMe = blockedById === myId;
  const archivedByMe = !!(selectedConversation && myId && (selectedConversation.archivedBy || []).includes(myId));
  const isOtherUserOnline = selectedConversation
    ? onlineUserIds.includes(getOtherUser(selectedConversation)?._id || '')
    : false;

  const toggleBlockConversation = async () => {
    if (!selectedConversation || !myId || actionLoading) return;
    if (isBlocked && !blockedByMe) return;

    setActionLoading('block');
    try {
      const updated = await apiRequest<Conversation>(`/messages/conversations/${selectedConversation._id}/block`, {
        method: 'PATCH',
        body: { userId: myId, blocked: blockedByMe ? false : true },
      });
      setSelectedConversation(updated);
      setConversations((prev) => prev.map((conversation) => (
        conversation._id === updated._id ? updated : conversation
      )));
      setToasts((prev) => [
        { id: `${Date.now()}`, text: blockedByMe ? 'Conversation unblocked' : 'Conversation blocked' },
        ...prev,
      ].slice(0, 3));
    } finally {
      setActionLoading(null);
    }
  };

  const toggleArchiveConversation = async () => {
    if (!selectedConversation || !myId || actionLoading) return;
    setActionLoading('archive');

    try {
      await apiRequest<Conversation>(`/messages/conversations/${selectedConversation._id}/archive`, {
        method: 'PATCH',
        body: { userId: myId, archived: !archivedByMe },
      });

      setToasts((prev) => [
        { id: `${Date.now()}`, text: archivedByMe ? 'Conversation moved to active' : 'Conversation archived' },
        ...prev,
      ].slice(0, 3));

      setSelectedConversation(null);
      setMessages([]);
      await loadConversations();
    } finally {
      setActionLoading(null);
    }
  };

  const deleteConversation = async () => {
    if (!selectedConversation || !myId || actionLoading) return;
    const confirmed = window.confirm('Delete this conversation permanently? This cannot be undone.');
    if (!confirmed) return;

    setActionLoading('delete');
    try {
      const targetId = selectedConversation._id;
      await apiRequest(`/messages/conversations/${targetId}`, {
        method: 'DELETE',
        body: { userId: myId },
      });
      setConversations((prev) => prev.filter((conversation) => conversation._id !== targetId));
      setSelectedConversation(null);
      setMessages([]);
      setToasts((prev) => [
        { id: `${Date.now()}`, text: 'Conversation deleted' },
        ...prev,
      ].slice(0, 3));
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return <div className="min-h-screen p-6">Loading messages...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-100 px-3 pb-4 pt-4 lg:px-6 lg:pb-6 lg:pt-6">
      <div className="fixed right-4 top-20 z-50 space-y-2">
        {toasts.map((toast) => (
          <div key={toast.id} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow">
            <p className="text-sm text-slate-700">{toast.text}</p>
            <button
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="mx-auto h-[calc(100vh-10.5rem)] max-w-7xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.08)] lg:h-[calc(100vh-9.5rem)]">
        <div className="grid h-full lg:grid-cols-[360px_1fr]">
          <aside className="border-r border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Chats</h2>
                <button onClick={() => setShowUserPicker((v) => !v)} className="rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800">New Chat</button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search people"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
                />
              </div>
              <div className="mt-3 inline-flex rounded-full border border-slate-200 bg-white p-1 text-xs font-medium">
                <button onClick={() => setShowArchived(false)} className={`rounded-full px-3 py-1 ${!showArchived ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Active</button>
                <button onClick={() => setShowArchived(true)} className={`rounded-full px-3 py-1 ${showArchived ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Archived</button>
              </div>
              {showUserPicker && (
                <div className="mt-3 max-h-44 overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                  {users.map((user) => (
                    <button key={user._id} onClick={() => startConversation(user)} className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50">
                      {user.fullName} <span className="text-slate-400">({user.role.replace('_', ' ')})</span>
                    </button>
                  ))}
                  {users.length === 0 && <p className="px-3 py-2 text-sm text-slate-500">No users available</p>}
                </div>
              )}
            </div>

            <div className="h-[calc(100%-138px)] overflow-y-auto px-2 py-2">
              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">{showArchived ? 'No archived conversations' : 'No conversations yet'}</div>
              ) : (
                filteredConversations.map((conversation) => {
                  const other = getOtherUser(conversation);
                  const isOnline = !!other?._id && onlineUserIds.includes(other._id);
                  return (
                    <button
                      key={conversation._id}
                      onClick={() => setSelectedConversation(conversation)}
                      className={`mb-2 w-full rounded-2xl border px-4 py-3 text-left transition-all ${selectedConversation?._id === conversation._id ? 'border-slate-900 bg-slate-900 text-white shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-3">
                          <div className={`grid h-10 w-10 place-items-center rounded-full text-xs font-bold ${selectedConversation?._id === conversation._id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
                            {initials(other?.fullName)}
                          </div>
                          <p className={`truncate font-medium ${selectedConversation?._id === conversation._id ? 'text-white' : 'text-slate-900'}`}>{other?.fullName || 'User'}</p>
                        </div>
                        <span className={`text-xs ${selectedConversation?._id === conversation._id ? 'text-slate-300' : 'text-slate-400'}`}>{new Date(conversation.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        <p className={`text-xs ${selectedConversation?._id === conversation._id ? 'text-slate-300' : 'text-slate-500'}`}>{isOnline ? 'Online' : 'Offline'} · {other?.role?.replace('_', ' ')}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <section className="flex flex-col bg-slate-50">
            {selectedConversation ? (
              <>
                <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
                  <div className="min-w-0 flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                      {initials(getOtherUser(selectedConversation)?.fullName)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{getOtherUser(selectedConversation)?.fullName}</p>
                      <p className="truncate text-xs text-slate-500">
                        {onlineUserIds.includes(getOtherUser(selectedConversation)?._id || '') ? 'Online' : 'Offline'} · {getOtherUser(selectedConversation)?.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleBlockConversation}
                      disabled={actionLoading !== null || (isBlocked && !blockedByMe)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${blockedByMe ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'} disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <ShieldBan className="h-3.5 w-3.5" />
                      {isBlocked && !blockedByMe ? 'Blocked' : blockedByMe ? 'Unblock' : 'Block'}
                    </button>
                    <button
                      onClick={toggleArchiveConversation}
                      disabled={actionLoading !== null}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-60"
                    >
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      {archivedByMe ? 'Unarchive' : 'Archive'}
                    </button>
                    <button
                      onClick={deleteConversation}
                      disabled={actionLoading !== null}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-200 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </header>

                {isBlocked && (
                  <div className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
                    {blockedByMe ? 'You blocked this conversation. Unblock to send messages.' : 'This conversation is blocked by the other user.'}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto bg-slate-100/80 p-4 lg:p-5">
                  {messages.length === 0 ? (
                    <div className="grid h-full place-items-center">
                      <div className="rounded-2xl border border-slate-200 bg-white px-8 py-7 text-center shadow-sm">
                        <p className="text-base font-semibold text-slate-800">No messages yet</p>
                        <p className="mt-1 text-sm text-slate-500">Start the conversation with a quick intro.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col">
                      <div className="mt-auto space-y-2 pb-2">
                      {messages.map((message) => {
                        const senderId = typeof message.senderId === 'string' ? message.senderId : message.senderId?._id;
                        const isMine = senderId === myId;
                        return (
                          <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ring-1 ${isMine ? 'rounded-br-md bg-slate-900 text-white ring-slate-800/50' : 'rounded-bl-md bg-white text-slate-900 ring-slate-200'}`}>
                              <p>{message.content}</p>
                              <p className={`mt-1 inline-flex w-full items-center justify-end gap-1 text-[10px] ${isMine ? 'text-slate-300' : 'text-slate-500'}`}>
                                {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                {isMine && (message.isRead
                                  ? <CheckCheck className={`h-3 w-3 ${isOtherUserOnline ? 'text-sky-300' : 'text-slate-400'}`} />
                                  : <Check className="h-3 w-3 text-slate-400" />)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                      </div>
                      <div ref={endRef} />
                    </div>
                  )}
                </div>

                <footer className="border-t border-slate-200 bg-white p-3">
                  <div className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
                    <input
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                      className="flex-1 rounded-xl border border-transparent bg-transparent px-4 py-2 text-sm outline-none focus:border-slate-200 disabled:cursor-not-allowed disabled:bg-slate-100"
                      placeholder={isBlocked ? 'Messaging disabled because this chat is blocked' : 'Type a message'}
                      disabled={isBlocked}
                    />
                    <button
                      onClick={sendMessage}
                      disabled={isBlocked}
                      className="rounded-xl bg-slate-900 p-2.5 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </footer>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-500">
                <div className="text-center">
                  <MessageSquare className="mx-auto mb-3 h-12 w-12 text-slate-300" />
                  <p>{showArchived ? 'Select an archived chat' : 'Select a conversation to start chatting'}</p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
