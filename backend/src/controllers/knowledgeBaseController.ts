import { Response, NextFunction } from 'express';
import knowledgeBaseService from '../services/knowledgeBaseService';
import { successResponse, errorResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

class KnowledgeBaseController {
  async createKnowledge(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const knowledge = await knowledgeBaseService.createKnowledge(data);

      return successResponse(
        res,
        'Knowledge created successfully',
        knowledge,
        201
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async getAllKnowledge(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { category, language } = req.query;

      const knowledge = await knowledgeBaseService.getAllKnowledge({
        category: category as string,
        language: language as string,
      });

      return successResponse(res, 'Knowledge fetched successfully', knowledge);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async searchKnowledge(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { q, language } = req.query;

      if (!q) {
        return errorResponse(res, 'Search query is required', 400);
      }

      const results = await knowledgeBaseService.searchKnowledge(
        q as string,
        language as string
      );

      return successResponse(res, 'Search completed', results);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async updateKnowledge(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const data = req.body;

      const knowledge = await knowledgeBaseService.updateKnowledge(id, data);

      return successResponse(res, 'Knowledge updated successfully', knowledge);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async deleteKnowledge(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await knowledgeBaseService.deleteKnowledge(id);

      return successResponse(res, result.message);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }
}

export default new KnowledgeBaseController();