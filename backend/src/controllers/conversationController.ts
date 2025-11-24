import { Response, NextFunction } from 'express';
import conversationService from '../services/conversationService';
import { successResponse, errorResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

class ConversationController {
  async createConversation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const conversation = await conversationService.createConversation(data);
      return successResponse(
        res,
        'Conversation created successfully',
        conversation,
        201
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async getAllConversations(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { channel, language, status } = req.query;

      const conversations = await conversationService.getAllConversations({
        channel: channel as string,
        language: language as string,
        status: status as string,
      });

      return successResponse(
        res,
        'Conversations fetched successfully',
        conversations
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async getConversationById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const conversation = await conversationService.getConversationById(id);

      return successResponse(
        res,
        'Conversation fetched successfully',
        conversation
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 404);
    }
  }

  async closeConversation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const conversation = await conversationService.closeConversation(id);

      return successResponse(
        res,
        'Conversation closed successfully',
        conversation
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async createMessage(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const message = await conversationService.createMessage(data);

      return successResponse(res, 'Message created successfully', message, 201);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async searchConversations(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { q } = req.query;

      if (!q) {
        return errorResponse(res, 'Search query is required', 400);
      }

      const conversations = await conversationService.searchConversations(q as string);

      return successResponse(
        res,
        'Search completed successfully',
        conversations
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async getConversationStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const stats = await conversationService.getConversationStats();

      return successResponse(
        res,
        'Conversation statistics fetched successfully',
        stats
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }
}

export default new ConversationController();
