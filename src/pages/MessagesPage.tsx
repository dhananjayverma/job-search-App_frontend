import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase, Conversation, Message, Profile } from '../lib/supabase';
import {
  Search,
  Send,
  Paperclip,
  Image,
  Mic,
  Smile,
  MoreVertical,
  Phone,
  Video,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  X,
  FileText,
  Play,
  Square,
  Calendar,
  ChevronLeft,
  Plus,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

const EMOJIS = ['😀', '😂', '🥰', '😍', '🤔', '😅', '👍', '👋', '🎉', '🔥', '❤️', '💯', '🙏', '😊', '🙌', '💪'];
const DEFAULT_AVATARS = [
  'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
  'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=200',
  'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=200',
  'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=200',
  'https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=200',
];

export default function MessagesPage() {
  const { profile } = useAuth();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typing, setTyping] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageSubscription = useRef<any>(null);
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const showTyping = () => { setTyping(true); if (typingTimeout.current) clearTimeout(typingTimeout.current); typingTimeout.current = setTimeout(() => setTyping(false), 3000); };
  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); };
  useEffect(() => { if (profile) { fetchConversations(); setupRealtimeMessages(); } return () => { if (messageSubscription.current) messageSubscription.current.unsubscribe(); }; }, [profile]);
  useEffect(() => { if (selectedConversation) { fetchMessages(selectedConversation.id); markMessagesAsRead(); } }, [selectedConversation]);
  useEffect(() => { const userId = searchParams.get('userId'); if (userId && profile && conversations.length > 0) { const existing = conversations.find(c => c.participant_one === userId || c.participant_two === userId); if (existing) setSelectedConversation(existing); else createConversation(userId); } }, [searchParams, conversations, profile]);
  useEffect(() => { scrollToBottom(); }, [messages]);

  const fetchConversations = async () => {
    if (!profile) return;
    try { const { data, error } = await supabase.from('conversations').select('*').or(`participant_one.eq.${profile.id},participant_two.eq.${profile.id}`).order('last_message_at', { ascending: false }); if (!error && data) { const conversationsWithUsers = await Promise.all(data.map(async (conv) => { const otherId = conv.participant_one === profile.id ? conv.participant_two : conv.participant_one; const { data: userData } = await supabase.from('profiles').select('*').eq('id', otherId).single(); const { data: lastMsg } = await supabase.from('messages').select('*').eq('conversation_id', conv.id).order('created_at', { ascending: false }).limit(1).single(); return { ...conv, other_user: userData as Profile, last_message: lastMsg as Message }; })); setConversations(conversationsWithUsers); } } catch (error) { console.error('Error fetching conversations:', error); } finally { setLoading(false); }
  };

  const createConversation = async (otherUserId: string) => { if (!profile) return; const { data, error } = await supabase.from('conversations').insert({ participant_one: profile.id, participant_two: otherUserId }).select().single(); if (!error && data) { const { data: userData } = await supabase.from('profiles').select('*').eq('id', otherUserId).single(); const newConv = { ...data, other_user: userData as Profile }; setConversations([newConv, ...conversations]); setSelectedConversation(newConv); } };

  const fetchMessages = async (conversationId: string) => { const { data } = await supabase.from('messages').select('*').eq('conversation_id', conversationId).order('created_at', { ascending: true }); setMessages((data as Message[]) || []); };

  const setupRealtimeMessages = () => { if (!profile) return; messageSubscription.current = supabase.channel('messages').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => { const newMsg = payload.new as Message; if (newMsg.conversation_id === selectedConversation?.id) setMessages((prev) => [...prev, newMsg]); fetchConversations(); }).subscribe(); };

  const markMessagesAsRead = async () => { if (!selectedConversation || !profile) return; await supabase.from('messages').update({ is_read: true }).eq('conversation_id', selectedConversation.id).neq('sender_id', profile.id).eq('is_read', false); };

  const sendMessage = async () => { if (!newMessage.trim() || !selectedConversation || !profile || sending) return; setSending(true); const messageContent = newMessage.trim(); setNewMessage(''); try { await supabase.from('messages').insert({ conversation_id: selectedConversation.id, sender_id: profile.id, content: messageContent, message_type: 'text' }); await supabase.from('conversations').update({ last_message_at: new Date().toISOString() }).eq('id', selectedConversation.id); await supabase.from('notifications').insert({ user_id: selectedConversation.other_user?.id, type: 'new_message', title: 'New Message', message: `${profile.full_name} sent you a message`, data: { conversation_id: selectedConversation.id } }); } catch (error) { console.error('Error sending message:', error); } finally { setSending(false); } };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'file' | 'image') => { const file = e.target.files?.[0]; if (!file || !selectedConversation || !profile) return; setSending(true); try { const fileExt = file.name.split('.').pop(); const fileName = `${profile.id}/${Date.now()}.${fileExt}`; const { error: uploadError } = await supabase.storage.from('chat-files').upload(fileName, file); if (!uploadError) { const { data } = supabase.storage.from('chat-files').getPublicUrl(fileName); await supabase.from('messages').insert({ conversation_id: selectedConversation.id, sender_id: profile.id, content: file.name, file_url: data.publicUrl, message_type: type }); } } catch (error) { console.error('Error uploading file:', error); } finally { setSending(false); } };

  const filteredConversations = conversations.filter((conv) => conv.other_user?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()));
  const requestVideoCall = () => alert('Video call feature coming soon!');

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-blue-500 mx-auto" />
          <p className="mt-4 text-slate-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-64px)] flex bg-gradient-to-br from-slate-50 to-white">
      {/* Conversations List */}
      <div className={`w-full lg:w-96 bg-white border-r border-slate-100 flex flex-col ${selectedConversation ? 'hidden lg:flex' : ''}`}>
        <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-slate-900">Messages</h2>
            <button className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <Send className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-600 font-medium">No conversations yet</p>
              <p className="text-sm text-slate-400 mt-1">Start by messaging a recruiter</p>
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setSelectedConversation(conv)}
                className={`w-full flex items-center gap-4 p-4 hover:bg-slate-50 transition-all ${selectedConversation?.id === conv.id ? 'bg-blue-50 border-r-4 border-blue-500' : ''}`}
              >
                <div className="relative">
                  <img
                    src={conv.other_user?.avatar_url || DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)]}
                    alt={conv.other_user?.full_name || 'User'}
                    className="w-14 h-14 rounded-2xl object-cover"
                  />
                  {conv.other_user?.is_online && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full" />
                  )}
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900 truncate">{conv.other_user?.full_name}</p>
                    <span className="text-xs text-slate-400">
                      {conv.last_message_at && formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: false })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 truncate mt-0.5">{conv.last_message?.content || 'Start a conversation'}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      {selectedConversation ? (
        <div className="flex-1 flex flex-col bg-gradient-to-br from-slate-50 to-white">
          {/* Chat Header */}
          <div className="bg-white border-b border-slate-100 p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <button onClick={() => setSelectedConversation(null)} className="lg:hidden p-2 hover:bg-slate-100 rounded-xl">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="relative">
                <img
                  src={selectedConversation.other_user?.avatar_url || DEFAULT_AVATARS[0]}
                  alt={selectedConversation.other_user?.full_name || 'User'}
                  className="w-12 h-12 rounded-2xl object-cover"
                />
                {selectedConversation.other_user?.is_online && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full" />
                )}
              </div>
              <div>
                <p className="font-bold text-slate-900">{selectedConversation.other_user?.full_name}</p>
                <p className="text-xs">
                  {typing ? <span className="text-blue-500 font-medium">typing...</span> :
                   selectedConversation.other_user?.is_online ? <span className="text-emerald-600">Online</span> :
                   selectedConversation.other_user?.last_seen ? <span className="text-slate-400">Last seen {formatDistanceToNow(new Date(selectedConversation.other_user.last_seen), { addSuffix: true })}</span> :
                   <span className="text-slate-400">Offline</span>}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={requestVideoCall} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors" title="Phone Call"><Phone className="w-5 h-5 text-slate-600" /></button>
              <button onClick={requestVideoCall} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors" title="Video Call"><Video className="w-5 h-5 text-slate-600" /></button>
              <button onClick={() => setShowScheduleModal(true)} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors" title="Schedule Interview"><Calendar className="w-5 h-5 text-slate-600" /></button>
              <button className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors"><MoreVertical className="w-5 h-5 text-slate-600" /></button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[url('data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 80 80%22 width=%2280%22 height=%2280%22><circle cx=%2240%22 cy=%2240%22 r=%221%22 fill=%22%23cbd5e1%22/></svg>')] bg-repeat bg-center">
            {messages.map((msg) => {
              const isOwn = msg.sender_id === profile?.id;
              const showCheck = isOwn ? msg.is_read ? <CheckCheck className="w-4 h-4 text-blue-400" /> : <Check className="w-4 h-4 text-slate-400" /> : null;
              return (
                <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group`}>
                  <div className={`relative max-w-xs lg:max-w-md ${isOwn ? 'order-1' : 'order-0'}`}>
                    {!isOwn && <img src={selectedConversation.other_user?.avatar_url || DEFAULT_AVATARS[0]} className="w-8 h-8 rounded-full object-cover mr-2 absolute -left-10 top-0.5" alt="" />}
                    <div className={`px-5 py-3 ${isOwn ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-3xl rounded-br-md shadow-lg shadow-blue-500/20' : 'bg-white text-slate-900 rounded-3xl rounded-bl-md shadow-sm border border-slate-100'}`}>
                      {msg.message_type === 'image' && msg.file_url && <img src={msg.file_url} alt="Shared" className="rounded-2xl max-w-full mb-2 max-h-64 object-cover" />}
                      {msg.message_type === 'file' && msg.file_url && <a href={msg.file_url} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 mb-2 underline ${isOwn ? 'text-blue-100' : 'text-blue-600'}`}><FileText className="w-4 h-4" />{msg.content}</a>}
                      {msg.message_type === 'text' && <p className="text-sm leading-relaxed">{msg.content}</p>}
                      {msg.message_type === 'voice' && <div className="flex items-center gap-3 py-1"><Play className="w-4 h-4" /><div className="flex-1 h-2 bg-white/30 rounded-full"><div className="w-2/3 h-full bg-white rounded-full" /></div></div>}
                      <p className={`text-xs mt-1.5 flex items-center gap-1 ${isOwn ? 'text-blue-100 justify-end' : 'text-slate-400'}`}>{format(new Date(msg.created_at), 'HH:mm')}{showCheck}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            {typing && (
              <div className="flex justify-start">
                <div className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-slate-100">
                  <div className="flex gap-1">
                    <span className="w-2.5 h-2.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2.5 h-2.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2.5 h-2.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <div className="bg-white border-t border-slate-100 p-4">
            <div className="flex items-end gap-2">
              <button onClick={() => fileInputRef.current?.click()} className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"><Paperclip className="w-5 h-5" /></button>
              <input ref={fileInputRef} type="file" onChange={(e) => handleFileUpload(e, 'file')} className="hidden" />
              <label className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"><Image className="w-5 h-5" /><input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'image')} className="hidden" /></label>
              <div className="relative flex-1">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => { setNewMessage(e.target.value); showTyping(); }}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="w-full pl-5 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
                <button onClick={() => setShowEmojis(!showEmojis)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><Smile className="w-5 h-5" /></button>
                {showEmojis && (
                  <div className="absolute bottom-full right-0 mb-2 bg-white rounded-2xl shadow-xl border border-slate-100 p-3 grid grid-cols-8 gap-1 animate-scale-in">
                    {EMOJIS.map((emoji) => (
                      <button key={emoji} onClick={() => { setNewMessage(newMessage + emoji); setShowEmojis(false); }} className="w-10 h-10 hover:bg-slate-100 rounded-lg text-lg">{emoji}</button>
                    ))}
                  </div>
                )}
              </div>
              {newMessage.trim() ? (
                <button onClick={sendMessage} disabled={sending} className="p-3.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-500/25">
                  {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              ) : (
                <button
                  onClick={isRecording ? () => setIsRecording(false) : () => setIsRecording(true)}
                  className={`p-3.5 rounded-2xl transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden lg:flex flex-1 items-center justify-center bg-gradient-to-br from-slate-50 to-white">
          <div className="text-center">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <Send className="w-10 h-10 text-blue-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Your Messages</h3>
            <p className="text-slate-500 max-w-sm">Select a conversation from the sidebar to start chatting with recruiters</p>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">Schedule Interview</h2>
              <button onClick={() => setShowScheduleModal(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Date & Time</label>
                <input type="datetime-local" className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Interview Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button className="py-3 px-3 bg-blue-50 border-2 border-blue-500 text-blue-700 rounded-xl text-sm font-medium flex items-center justify-center gap-1"><Video className="w-4 h-4" /> Video</button>
                  <button className="py-3 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm flex items-center justify-center gap-1">Phone</button>
                  <button className="py-3 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm">On-site</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Notes (Optional)</label>
                <textarea placeholder="Add any notes for the candidate..." rows={3} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowScheduleModal(false)} className="flex-1 py-3 border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 transition-colors">Cancel</button>
              <button onClick={() => setShowScheduleModal(false)} className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors">Send Invitation</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
