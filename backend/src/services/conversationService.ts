import prisma from '../config/database';
import logger from '../utils/logger';

export interface CreateConversationData {
  customerPhone: string;
  customerName?: string;
  channel: string;
  language?: string;
}

export interface CreateMessageData {
  conversationId: string;
  phone: string;
  senderType: string;
  message: string;
  channel: string;
  language?: string;
  intent?: string;
  sentiment?: string;
}

class ConversationService {
  async createConversation(data: CreateConversationData) {
    const conversation = await prisma.conversation.create({
      data: {
        ...data,
        language: data.language || 'en',
        status: 'ACTIVE',
      },
    });

    logger.info(`New conversation started: ${conversation.id}`);
    return conversation;
  }

  async getOrCreateConversation(
    phone: string,
    channel: string,
    customerName?: string
  ) {
    // Check if there's an active conversation
    let conversation = await prisma.conversation.findFirst({
      where: { customerPhone: phone, channel, status: 'ACTIVE' },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    // If no active conversation, create one
    if (!conversation) {
      const newConversation = await this.createConversation({
        customerPhone: phone,
        customerName,
        channel,
      });

      // Re-fetch the conversation with messages to satisfy TS
      conversation = await prisma.conversation.findUnique({
        where: { id: newConversation.id },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      });
      
      if (!conversation) {
        throw new Error('Failed to create conversation');
      }
    }

    return conversation;
  }

  async getAllConversations(filters?: {
    channel?: string;
    language?: string;
    status?: string;
  }) {
    const conversations = await prisma.conversation.findMany({
      where: {
        ...(filters?.channel && { channel: filters.channel }),
        ...(filters?.language && { language: filters.language }),
        ...(filters?.status && { status: filters.status }),
      },
      include: {
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { startedAt: 'desc' },
    });

    return conversations;
  }

  async getConversationById(conversationId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!conversation) throw new Error('Conversation not found');

    return conversation;
  }

  async closeConversation(conversationId: string) {
    const conversation = await prisma.conversation.update({
      where: { id: conversationId },
      data: { status: 'CLOSED', endedAt: new Date() },
    });

    logger.info(`Conversation closed: ${conversationId}`);
    return conversation;
  }

  async createMessage(data: CreateMessageData) {
    const message = await prisma.message.create({
      data: { ...data, language: data.language || 'en' },
    });

    logger.info(`New message in conversation: ${data.conversationId}`);
    return message;
  }

  async getMessagesByConversation(conversationId: string) {
    return await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async searchConversations(query: string) {
    return await prisma.conversation.findMany({
      where: {
        OR: [
          { customerPhone: { contains: query } },
          { customerName: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: { messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { startedAt: 'desc' },
    });
  }

  async getConversationStats() {
    const [total, active, closed] = await Promise.all([
      prisma.conversation.count(),
      prisma.conversation.count({ where: { status: 'ACTIVE' } }),
      prisma.conversation.count({ where: { status: 'CLOSED' } }),
    ]);

    const [whatsapp, website, webapp] = await Promise.all([
      prisma.conversation.count({ where: { channel: 'whatsapp' } }),
      prisma.conversation.count({ where: { channel: 'website' } }),
      prisma.conversation.count({ where: { channel: 'webapp' } }),
    ]);

    const totalMessages = await prisma.message.count();

    const avgMessagesPerConversation =
      total > 0 ? (totalMessages / total).toFixed(2) : '0';

    return {
      total,
      byStatus: { active, closed },
      byChannel: { whatsapp, website, webapp },
      totalMessages,
      avgMessagesPerConversation,
    };
  }
}

export default new ConversationService();