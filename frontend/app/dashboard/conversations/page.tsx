'use client';

import { useEffect, useState, useRef } from 'react';
import apiClient from '@/lib/api-client';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';
import {
  MessageSquare,
  Send,
  Phone,
  Search,
  Filter,
  Clock,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Message {
  id: string;
  senderType: string;
  message: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  customerPhone: string;
  customerName?: string;
  channel: string;
  language: string;
  status: string;
  startedAt: string;
  messages?: Message[];
}

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { token } = useAuthStore();

  useEffect(() => {
    fetchConversations();
    initializeSocket();

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
      
      if (socket) {
        socket.emit('join-conversation', selectedConversation.id);
      }
    }
  }, [selectedConversation, socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeSocket = () => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      auth: {
        token: token,
      },
    });

    newSocket.on('connect', () => {
      console.log('Socket connected');
    });

    newSocket.on('new-message', (data) => {
      if (selectedConversation && data.conversationId === selectedConversation.id) {
        setMessages((prev) => [...prev, {
          id: Date.now().toString(),
          senderType: data.senderType,
          message: data.message,
          createdAt: data.timestamp,
        }]);
      }
    });

    setSocket(newSocket);
  };

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/conversations');
      setConversations(response.data.data);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      const response = await apiClient.get(`/conversations/${conversationId}`);
      setMessages(response.data.data.messages || []);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      await apiClient.post('/widget/agent-message', {
        conversationId: selectedConversation.id,
        message: newMessage,
      });

      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getChannelBadgeColor = (channel: string) => {
    switch (channel) {
      case 'whatsapp':
        return 'bg-green-100 text-green-800';
      case 'website':
        return 'bg-blue-100 text-blue-800';
      case 'webapp':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Conversations</h1>

      <div className="grid grid-cols-12 gap-6">
        {/* Conversations List */}
        <div className="col-span-4 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                placeholder="Search conversations..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="overflow-y-auto h-[calc(100vh-300px)]">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-gray-600">Loading...</div>
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <MessageSquare size={48} className="mb-4 opacity-50" />
                <p>No conversations</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv)}
                  className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedConversation?.id === conv.id ? 'bg-purple-50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="font-medium text-gray-900">
                      {conv.customerName || conv.customerPhone}
                    </div>
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${getChannelBadgeColor(
                        conv.channel
                      )}`}
                    >
                      {conv.channel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} />
                    {conv.customerPhone}
                  </div>
                  <div className="text-xs text-gray-500 mt-2">
                    <Clock size={12} className="inline mr-1" />
                    {formatDistanceToNow(new Date(conv.startedAt), {
                      addSuffix: true,
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="col-span-8 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-200">
                <div className="font-semibold text-gray-900">
                  {selectedConversation.customerName ||
                    selectedConversation.customerPhone}
                </div>
                <div className="text-sm text-gray-600">
                  {selectedConversation.customerPhone} •{' '}
                  <span className="capitalize">{selectedConversation.channel}</span>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 h-[calc(100vh-450px)]">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.senderType === 'customer'
                        ? 'justify-start'
                        : 'justify-end'
                    }`}
                  >
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    msg.senderType === 'customer'
                      ? 'bg-white border border-gray-200'
                      : msg.senderType === 'ai'
                      ? 'bg-blue-100 text-blue-900'
                      : 'bg-purple-600 text-white'
                  }`}
                >
                  <div className="text-sm">{msg.message}</div>
                  <div
                    className={`text-xs mt-1 ${
                      msg.senderType === 'agent'
                        ? 'text-purple-200'
                        : 'text-gray-500'
                    }`}
                  >
                    {formatDistanceToNow(new Date(msg.createdAt), {
                      addSuffix: true,
                    })}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                onClick={sendMessage}
                disabled={!newMessage.trim()}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
          <MessageSquare size={64} className="mb-4 opacity-50" />
          <p className="text-lg">Select a conversation to start chatting</p>
        </div>
      )}
    </div>
  </div>
</div>
);
}