import { useState, useEffect, useRef } from 'react';
import { supabase, Chat as ChatType, Message, Profile, TutorProfile } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Send, MessageSquare } from 'lucide-react';

type ChatWithParticipants = ChatType & {
  student: Profile;
  tutor: Profile & {
    tutor_profiles: TutorProfile[];
  };
};

export default function Chat() {
  const { user, profile } = useAuth();
  const [chats, setChats] = useState<ChatWithParticipants[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatWithParticipants | null>(null);
  const [messages, setMessages] = useState<(Message & { sender: Profile })[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadChats();
  }, []);

  useEffect(() => {
    if (selectedChat) {
      loadMessages(selectedChat.id);
      subscribeToMessages(selectedChat.id);
    }
  }, [selectedChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChats = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('chats')
      .select(`
        *,
        student:profiles!chats_student_id_fkey(*),
        tutor:profiles!chats_tutor_id_fkey(*, tutor_profiles(*))
      `)
      .or(`student_id.eq.${user.id},tutor_id.eq.${user.id}`)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error loading chats:', error);
    } else {
      setChats(data as ChatWithParticipants[]);
      if (data.length > 0 && !selectedChat) {
        setSelectedChat(data[0] as ChatWithParticipants);
      }
    }
    setLoading(false);
  };

  const loadMessages = async (chatId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:profiles!messages_sender_id_fkey(*)')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error);
    } else {
      setMessages(data as (Message & { sender: Profile })[]);

      const unreadMessages = data.filter(
        (msg: Message) => msg.sender_id !== user?.id && !msg.is_read
      );

      if (unreadMessages.length > 0) {
        await supabase
          .from('messages')
          .update({ is_read: true })
          .in('id', unreadMessages.map((msg: Message) => msg.id));
      }
    }
  };

  const subscribeToMessages = (chatId: string) => {
    const channel = supabase
      .channel(`messages:${chatId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        async (payload) => {
          const { data: senderData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', payload.new.sender_id)
            .single();

          if (senderData) {
            setMessages((prev) => [
              ...prev,
              { ...payload.new, sender: senderData } as Message & { sender: Profile },
            ]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat || !user) return;

    const { error } = await supabase.from('messages').insert({
      chat_id: selectedChat.id,
      sender_id: user.id,
      message: newMessage.trim(),
    });

    if (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } else {
      setNewMessage('');

      await supabase
        .from('chats')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', selectedChat.id);
    }
  };

  const getOtherParticipant = (chat: ChatWithParticipants) => {
    return chat.student_id === user?.id ? chat.tutor : chat.student;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (chats.length === 0) {
    return (
      <div className="text-center py-12">
        <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No conversations yet</h3>
        <p className="text-gray-500">
          {profile?.user_type === 'student'
            ? 'Start chatting with a tutor from the Find Tutors page'
            : 'Students will be able to message you once they find your profile'}
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Messages</h2>

      <div className="bg-white rounded-xl shadow-md overflow-hidden" style={{ height: '600px' }}>
        <div className="flex h-full">
          <div className="w-1/3 border-r border-gray-200 overflow-y-auto">
            {chats.map((chat) => {
              const participant = getOtherParticipant(chat);
              return (
                <button
                  key={chat.id}
                  onClick={() => setSelectedChat(chat)}
                  className={`w-full p-4 border-b border-gray-200 hover:bg-gray-50 transition text-left ${
                    selectedChat?.id === chat.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {participant.full_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {participant.full_name}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">{participant.user_type}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex-1 flex flex-col">
            {selectedChat ? (
              <>
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {getOtherParticipant(selectedChat).full_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {getOtherParticipant(selectedChat).full_name}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {getOtherParticipant(selectedChat).user_type}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message) => {
                    const isOwn = message.sender_id === user?.id;
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                            isOwn
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-900'
                          }`}
                        >
                          <p className="text-sm">{message.message}</p>
                          <p
                            className={`text-xs mt-1 ${
                              isOwn ? 'text-blue-100' : 'text-gray-500'
                            }`}
                          >
                            {new Date(message.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <form onSubmit={sendMessage} className="p-4 border-t border-gray-200">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim()}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Send
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                Select a conversation to start messaging
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
