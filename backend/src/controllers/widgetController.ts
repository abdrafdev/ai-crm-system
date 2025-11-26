import { Request, Response } from 'express';
import widgetChatService from '../services/widgetChatService';
import conversationService from '../services/conversationService';
import { successResponse, errorResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

class WidgetController {
  async sendMessage(req: Request, res: Response) {
    try {
      const { phone, message, customerName, email } = req.body;

      if (!phone || !message) {
        return errorResponse(res, 'Phone and message are required', 400);
      }

      const result = await widgetChatService.processWidgetMessage(
        phone,
        message,
        customerName,
        email
      );

      return successResponse(res, 'Message sent successfully', result);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async getConversation(req: Request, res: Response) {
    try {
      const { phone, channel } = req.query;

      if (!phone || !channel) {
        return errorResponse(res, 'Phone and channel are required', 400);
      }

      const conversation = await conversationService.getOrCreateConversation(
        phone as string,
        channel as string
      );

      return successResponse(res, 'Conversation fetched successfully', conversation);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async sendAgentMessage(req: AuthRequest, res: Response) {
    try {
      const { conversationId, message } = req.body;

      if (!conversationId || !message) {
        return errorResponse(res, 'Conversation ID and message are required', 400);
      }

      if (!req.user) {
        return errorResponse(res, 'User not authenticated', 401);
      }

      const result = await widgetChatService.sendAgentMessage(
        conversationId,
        req.user.userId,
        message
      );

      return successResponse(res, 'Agent message sent successfully', result);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }
}

export default new WidgetController();