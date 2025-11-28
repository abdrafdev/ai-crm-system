'use client';

import { useEffect, useState } from 'react';
import apiClient from '@/lib/api-client';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp,
  Users,
  MessageSquare,
  Ticket as TicketIcon,
  Calendar,
} from 'lucide-react';

export default function AnalyticsPage() {
  const [stats, setStats] = useState({
    leads: null,
    tickets: null,
    conversations: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const [leadsRes, ticketsRes, conversationsRes] = await Promise.all([
        apiClient.get('/leads/stats'),
        apiClient.get('/tickets/stats'),
        apiClient.get('/conversations/stats'),
      ]);

      setStats({
        leads: leadsRes.data.data,
        tickets: ticketsRes.data.data,
        conversations: conversationsRes.data.data,
      });
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading analytics...</div>
      </div>
    );
  }

  // Prepare chart data
  const leadScoreData = [
    { name: 'High', value: stats.leads?.byScore.high || 0, color: '#ef4444' },
    { name: 'Medium', value: stats.leads?.byScore.medium || 0, color: '#f59e0b' },
    { name: 'Low', value: stats.leads?.byScore.low || 0, color: '#10b981' },
  ];

  const leadStatusData = [
    { name: 'New', count: stats.leads?.byStatus.new || 0 },
    { name: 'Contacted', count: stats.leads?.byStatus.contacted || 0 },
    { name: 'Qualified', count: stats.leads?.byStatus.qualified || 0 },
    { name: 'Converted', count: stats.leads?.byStatus.converted || 0 },
    { name: 'Lost', count: stats.leads?.byStatus.lost || 0 },
  ];

  const ticketPriorityData = [
    { name: 'Urgent', value: stats.tickets?.byPriority.urgent || 0, color: '#dc2626' },
    { name: 'High', value: stats.tickets?.byPriority.high || 0, color: '#f97316' },
    { name: 'Medium', value: stats.tickets?.byPriority.medium || 0, color: '#facc15' },
    { name: 'Low', value: stats.tickets?.byPriority.low || 0, color: '#22c55e' },
  ];

  const conversationChannelData = [
    { name: 'WhatsApp', value: stats.conversations?.byChannel.whatsapp || 0 },
    { name: 'Website', value: stats.conversations?.byChannel.website || 0 },
    { name: 'Web App', value: stats.conversations?.byChannel.webapp || 0 },
  ];

  const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-1">Insights and performance metrics</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
          <Users size={32} className="mb-4 opacity-80" />
          <div className="text-3xl font-bold">{stats.leads?.total || 0}</div>
          <div className="text-blue-100 mt-1">Total Leads</div>
          <div className="text-sm text-blue-100 mt-2">
            Conversion: {stats.leads?.conversionRate || '0%'}
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-lg p-6 text-white">
          <TicketIcon size={32} className="mb-4 opacity-80" />
          <div className="text-3xl font-bold">{stats.tickets?.total || 0}</div>
          <div className="text-yellow-100 mt-1">Total Tickets</div>
          <div className="text-sm text-yellow-100 mt-2">
            Resolution: {stats.tickets?.resolutionRate || '0%'}
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg p-6 text-white">
          <MessageSquare size={32} className="mb-4 opacity-80" />
          <div className="text-3xl font-bold">{stats.conversations?.total || 0}</div>
          <div className="text-green-100 mt-1">Conversations</div>
          <div className="text-sm text-green-100 mt-2">
            Avg: {stats.conversations?.avgMessagesPerConversation || 0} msgs
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg p-6 text-white">
          <TrendingUp size={32} className="mb-4 opacity-80" />
          <div className="text-3xl font-bold">
            {stats.conversations?.byStatus.active || 0}
          </div>
          <div className="text-purple-100 mt-1">Active Chats</div>
          <div className="text-sm text-purple-100 mt-2">Live conversations</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Lead Score Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold mb-4">Lead Score Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={leadScoreData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${(percent * 100).toFixed(0)}%`
                }
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {leadScoreData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Lead Status Funnel */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold mb-4">Lead Status Funnel</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={leadStatusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#8b5cf6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Ticket Priority */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold mb-4">Ticket Priority Breakdown</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={ticketPriorityData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${(percent * 100).toFixed(0)}%`
                }
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {ticketPriorityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Conversation Channels */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold mb-4">Conversations by Channel</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={conversationChannelData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lead Details */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Users size={20} />
            Lead Insights
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Leads</span>
              <span className="font-semibold">{stats.leads?.total || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">High Priority</span>
              <span className="font-semibold text-red-600">
                {stats.leads?.byScore.high || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Converted</span>
              <span className="font-semibold text-green-600">
                {stats.leads?.byStatus.converted || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Conversion Rate</span>
              <span className="font-semibold text-blue-600">
                {stats.leads?.conversionRate || '0%'}
              </span>
            </div>
          </div>
        </div>

        {/* Ticket Details */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TicketIcon size={20} />
            Ticket Insights
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Tickets</span>
              <span className="font-semibold">{stats.tickets?.total || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Open Tickets</span>
              <span className="font-semibold text-blue-600">
                {stats.tickets?.byStatus.open || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Resolved</span>
              <span className="font-semibold text-green-600">
                {stats.tickets?.byStatus.resolved || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Avg Resolution Time</span>
              <span className="font-semibold text-purple-600">
                {stats.tickets?.avgResolutionTime || '0 mins'}
              </span>
            </div>
          </div>
        </div>

        {/* Conversation Details */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <MessageSquare size={20} />
            Chat Insights
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Chats</span>
              <span className="font-semibold">{stats.conversations?.total || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Active</span>
              <span className="font-semibold text-green-600">
                {stats.conversations?.byStatus.active || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Messages</span>
              <span className="font-semibold text-blue-600">
                {stats.conversations?.totalMessages || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Avg per Chat</span>
              <span className="font-semibold text-purple-600">
                {stats.conversations?.avgMessagesPerConversation || 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}