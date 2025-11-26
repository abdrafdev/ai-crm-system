'use client';

import { useEffect, useState } from 'react';
import apiClient from '@/lib/api-client';
import { Users, Ticket, MessageSquare, TrendingUp } from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    leads: { total: 0, high: 0, medium: 0, low: 0 },
    tickets: { total: 0, open: 0, resolved: 0 },
    conversations: { total: 0, active: 0 },
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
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
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  const cards = [
    {
      title: 'Total Leads',
      value: stats.leads.total,
      subtitle: `${stats.leads.high} high priority`,
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      title: 'Open Tickets',
      value: stats.tickets.byStatus.open,
      subtitle: `${stats.tickets.total} total tickets`,
      icon: Ticket,
      color: 'bg-yellow-500',
    },
    {
      title: 'Active Chats',
      value: stats.conversations.byStatus.active,
      subtitle: `${stats.conversations.total} total`,
      icon: MessageSquare,
      color: 'bg-green-500',
    },
    {
      title: 'Conversion Rate',
      value: stats.leads.conversionRate || '0%',
      subtitle: 'Lead to customer',
      icon: TrendingUp,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map((card) => (
          <div
            key={card.title}
            className="bg-white rounded-lg p-6 shadow-sm border border-gray-200"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`${card.color} p-3 rounded-lg`}>
                <card.icon className="text-white" size={24} />
              </div>
            </div>
            <h3 className="text-gray-600 text-sm font-medium">{card.title}</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">{card.value}</p>
            <p className="text-gray-500 text-sm mt-1">{card.subtitle}</p>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
        <p className="text-gray-600">Activity feed coming soon...</p>
      </div>
    </div>
  );
}