import { Request, Response } from 'express';
import crypto from 'crypto';
import whatsappService from '../services/whatsappService';
import aiService from '../services/aiService';
import conversationService from '../services/conversationService';
import leadService from '../services/leadService';
import ticketService from '../services/ticketService';
import knowledgeBaseService from '../services/knowledgeBaseService';
import { successResponse, errorResponse } from '../utils/response';
import logger from '../utils/logger';

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'your-verify-token';

class WhatsAppController {
  // Webhook verification (GET)
  async verifyWebhook(req: Request, res: Response) {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      logger.info('✅ Webhook verified successfully');
      return res.status(200).send(challenge);
    } else {
      logger.error('❌ Webhook verification failed');
      return res.sendStatus(403);
    }
  }

  // Webhook message handler (POST)
  async handleWebhook(req: Request, res: Response) {
    try {
      const body = req.body;

      // Quickly respond to WhatsApp
      res.sendStatus(200);

      // Process webhook asynchronously
      if (body.object === 'whatsapp_business_account') {
        const entry = body.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;

        if (value?.messages) {
          const message = value.messages[0];
          await this.processIncomingMessage(message, value);
        }

        if (value?.statuses) {
          const status = value.statuses[0];
          logger.info(`Message status: ${status.status} - ${status.id}`);
        }
      }
    } catch (error: any) {
      logger.error('Webhook processing error:', error);
    }
  }

  // Process incoming WhatsApp message
  private async processIncomingMessage(message: any, value: any) {
    try {
      const from = message.from; // Phone number
      const messageId = message.id;
      const messageBody = message.text?.body || '';
      const messageType = message.type;

      logger.info(`📨 Received message from ${from}: ${messageBody}`);

      // Only process text messages for now
      if (messageType !== 'text') {
        await whatsappService.sendMessage(
          from,
          'Sorry, I can only process text messages at the moment.'
        );
        return;
      }

      // Mark message as read
      await whatsappService.markAsRead(messageId);

      // Get or create conversation
      const conversation = await conversationService.getOrCreateConversation(
        from,
        'whatsapp'
      );

      // Store incoming message
      await conversationService.createMessage({
        conversationId: conversation.id,
        phone: from,
        senderType: 'customer',
        message: messageBody,
        channel: 'whatsapp',
      });

      // Get previous messages for context
      const previousMessages = conversation.messages
        ?.slice(-5)
        .map((m) => m.message) || [];

      // Process with AI
      const aiResult = await aiService.processMessage(
        messageBody,
        from,
        'whatsapp',
        previousMessages
      );

      logger.info(`🤖 AI classified as: ${aiResult.intent} (${aiResult.confidence})`);

      // Handle based on intent
      switch (aiResult.intent) {
        case 'sales':
          await this.handleSalesIntent(from, aiResult, conversation.id);
          break;

        case 'support':
          await this.handleSupportIntent(from, aiResult, conversation.id);
          break;

        case 'faq':
          await this.handleFAQIntent(from, aiResult, conversation.id, messageBody);
          break;

        case 'escalate':
          await this.handleEscalation(from, conversation.id);
          break;

        case 'greeting':
        case 'unknown':
        default:
          await this.handleGeneralResponse(from, aiResult, conversation.id);
          break;
      }
    } catch (error: any) {
      logger.error('Process message error:', error);
      // Send error message to user
      await whatsappService.sendMessage(
        message.from,
        'Sorry, I encountered an error. Please try again or contact support.'
      );
    }
  }

  private async handleSalesIntent(phone: string, aiResult: any, conversationId: string) {
    try {
      // Create lead
      const leadData = {
        phone,
        name: aiResult.extractedData?.name,
        email: aiResult.extractedData?.email,
        interest: aiResult.extractedData?.interest,
        budget: aiResult.extractedData?.budget,
        urgency: aiResult.extractedData?.urgency,
        source: 'whatsapp',
      };

      const lead = await leadService.createLead(leadData);

      logger.info(`✅ Lead created: ${lead.id} - Score: ${lead.score}`);

      // Send response
      const response =
        aiResult.suggestedResponse ||
        `Thank you for your interest! I've created a lead (ID: ${lead.id.slice(0, 8)}) and our sales team will contact you shortly.`;

      await whatsappService.sendMessage(phone, response);

      // Store AI response
      await conversationService.createMessage({
        conversationId,
        phone,
        senderType: 'ai',
        message: response,
        channel: 'whatsapp',
        intent: 'sales',
      });
    } catch (error: any) {
      logger.error('Handle sales intent error:', error);
      throw error;
    }
  }

  private async handleSupportIntent(phone: string, aiResult: any, conversationId: string) {
    try {
      // Create ticket
      const ticketData = {
        phone,
        customerName: aiResult.extractedData?.name,
        email: aiResult.extractedData?.email,
        issue: aiResult.extractedData?.issue || 'Support request via WhatsApp',
        description: aiResult.extractedData?.description,
        category: aiResult.extractedData?.category || 'general',
      };

      const ticket = await ticketService.createTicket(ticketData);

      logger.info(`🎫 Ticket created: ${ticket.id} - Priority: ${ticket.priority}`);

      // Send response
      const response =
        aiResult.suggestedResponse ||
        `I've created a support ticket (ID: ${ticket.id.slice(0, 8)}) with ${ticket.priority} priority. Our team will assist you shortly.`;

      await whatsappService.sendMessage(phone, response);

      // Store AI response
      await conversationService.createMessage({
        conversationId,
        phone,
        senderType: 'ai',
        message: response,
        channel: 'whatsapp',
        intent: 'support',
      });
    } catch (error: any) {
      logger.error('Handle support intent error:', error);
      throw error;
    }
  }

  private async handleFAQIntent(
    phone: string,
    aiResult: any,
    conversationId: string,
    query: string
  ) {
    try {
      // Search knowledge base
      const answer = await knowledgeBaseService.semanticSearch(
        query,
        aiResult.language
      );

      const response =
        answer ||
        aiResult.suggestedResponse ||
        'I understand your question. Let me connect you with a team member who can help.';

      await whatsappService.sendMessage(phone, response);

      // Store AI response
      await conversationService.createMessage({
        conversationId,
        phone,
        senderType: 'ai',
        message: response,
        channel: 'whatsapp',
        intent: 'faq',
      });
    } catch (error: any) {
      logger.error('Handle FAQ intent error:', error);
      throw error;
    }
  }

  private async handleEscalation(phone: string, conversationId: string) {
    try {
      // TODO: Notify human agents
      const response =
        'I understand you need additional assistance. Connecting you with a human agent now. Please hold on.';

      await whatsappService.sendMessage(phone, response);

      // Store AI response
      await conversationService.createMessage({
        conversationId,
        phone,
        senderType: 'ai',
        message: response,
        channel: 'whatsapp',
        intent: 'escalate',
      });

      // Update conversation to require human
      await conversationService.getConversationById(conversationId);
      // TODO: Assign to agent
    } catch (error: any) {
      logger.error('Handle escalation error:', error);
      throw error;
    }
  }

  private async handleGeneralResponse(phone: string, aiResult: any, conversationId: string) {
    try {
      const response =
        aiResult.suggestedResponse ||
        'Hello! How can I assist you today? I can help with product inquiries, support issues, orgeneral questions.';
  await whatsappService.sendMessage(phone, response);

  // Store AI response
  await conversationService.createMessage({
    conversationId,
    phone,
    senderType: 'ai',
    message: response,
    channel: 'whatsapp',
    intent: aiResult.intent,
  });
} catch (error: any) {
  logger.error('Handle general response error:', error);
  throw error;
}
}
// Manual send message endpoint
async sendMessage(req: Request, res: Response) {
try {
const { to, message } = req.body;
  if (!to || !message) {
    return errorResponse(res, 'Phone number and message are required', 400);
  }

  const result = await whatsappService.sendMessage(to, message);

  return successResponse(res, 'Message sent successfully', result);
} catch (error: any) {
  return errorResponse(res, error.message, 500);
}
}
}
export default new WhatsAppController();