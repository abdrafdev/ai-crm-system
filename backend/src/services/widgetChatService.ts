import conversationService from './conversationService';
import aiService from './aiService';
import leadService from './leadService';
import ticketService from './ticketService';
import websocketService from './websocketService';
import logger from '../utils/logger';

class WidgetChatService {
  async processWidgetMessage(
    phone: string,
    message: string,
    customerName?: string,
    email?: string
  ) {
    try {
      // Get or create conversation
      const conversation = await conversationService.getOrCreateConversation(
        phone,
        'website',
        customerName
      );

      // Store incoming message
      await conversationService.createMessage({
        conversationId: conversation.id,
        phone,
        senderType: 'customer',
        message,
        channel: 'website',
      });

      // Emit to all connected clients in this conversation
      websocketService.sendMessageToConversation(conversation.id, 'new-message', {
        conversationId: conversation.id,
        senderType: 'customer',
        message,
        timestamp: new Date(),
      });

      // Get conversation history for context
      const messages = await conversationService.getMessagesByConversation(
        conversation.id
      );
      const previousMessages = messages.slice(-5).map((m) => m.message);

      // Process with AI
      const aiResult = await aiService.processMessage(
        message,
        phone,
        'website',
        previousMessages
      );

      logger.info(`🤖 Widget AI classified as: ${aiResult.intent}`);

      // Handle based on intent
      let response = aiResult.suggestedResponse || 'How can I help you today?';

      switch (aiResult.intent) {
        case 'sales':
          // Create lead
          await leadService.createLead({
            phone,
            name: customerName || aiResult.extractedData?.name,
            email: email || aiResult.extractedData?.email,
            interest: aiResult.extractedData?.interest,
            budget: aiResult.extractedData?.budget,
            urgency: aiResult.extractedData?.urgency,
            source: 'website',
          });
          break;

        case 'support':
          // Create ticket
          await ticketService.createTicket({
            phone,
            customerName: customerName || aiResult.extractedData?.name,
            email: email || aiResult.extractedData?.email,
            issue: aiResult.extractedData?.issue || 'Support request via website',
            description: message,
            category: aiResult.extractedData?.category || 'general',
          });
          break;

        case 'escalate':
          response = 'Let me connect you with a human agent. Please wait a moment.';
          // TODO: Notify agents
          break;
      }

      // Store AI response
      await conversationService.createMessage({
        conversationId: conversation.id,
        phone,
        senderType: 'ai',
        message: response,
        channel: 'website',
        intent: aiResult.intent,
        sentiment: aiResult.sentiment,
      });

      // Emit AI response
      websocketService.sendMessageToConversation(conversation.id, 'new-message', {
        conversationId: conversation.id,
        senderType: 'ai',
        message: response,
        timestamp: new Date(),
      });

      return {
        conversationId: conversation.id,
        response,
        intent: aiResult.intent,
      };
    } catch (error: any) {
      logger.error('Widget chat processing error:', error);
      throw error;
    }
  }

  async sendAgentMessage(conversationId: string, agentId: string, message: string) {
    try {
      const conversation = await conversationService.getConversationById(conversationId);

      // Store agent message
      await conversationService.createMessage({
        conversationId,
        phone: conversation.customerPhone,
        senderType: 'agent',
        message,
        channel: conversation.channel,
      });

      // Emit to conversation room
      websocketService.sendMessageToConversation(conversationId, 'new-message', {
        conversationId,
        senderType: 'agent',
        message,
        agentId,
        timestamp: new Date(),
      });

      return { success: true };
    } catch (error: any) {
      logger.error('Send agent message error:', error);
      throw error;
    }
  }
}

export default new WidgetChatService();