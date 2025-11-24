import { Response, NextFunction } from 'express';
import leadService from '../services/leadService';
import { successResponse, errorResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

class LeadController {
  async createLead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const lead = await leadService.createLead(data);

      return successResponse(res, 'Lead created successfully', lead, 201);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async getAllLeads(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { status, score, source, assignedTo } = req.query;

      // If user is not admin, only show their assigned leads
      let filterAssignedTo: string | undefined = assignedTo as string | undefined;
      if (req.user?.role !== 'admin' && !assignedTo) {
        if (!req.user?.userId) {
          return errorResponse(res, 'User ID not found', 400);
        }
        filterAssignedTo = req.user.userId;
      }

      const leads = await leadService.getAllLeads({
        status: status as string | undefined,
        score: score as string | undefined,
        source: source as string | undefined,
        assignedTo: filterAssignedTo,
      });

      return successResponse(res, 'Leads fetched successfully', leads);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async getLeadById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const lead = await leadService.getLeadById(id);

      return successResponse(res, 'Lead fetched successfully', lead);
    } catch (error: any) {
      return errorResponse(res, error.message, 404);
    }
  }

  async updateLead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const data = req.body;

      const lead = await leadService.updateLead(id, data);

      return successResponse(res, 'Lead updated successfully', lead);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async deleteLead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await leadService.deleteLead(id);

      return successResponse(res, result.message);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async getLeadStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      // If not admin, show only their stats
      const userId =
        req.user?.role === 'admin' ? undefined : req.user?.userId;

      if (req.user?.role !== 'admin' && !userId) {
        return errorResponse(res, 'User ID not found', 400);
      }

      const stats = await leadService.getLeadStats(userId);

      return successResponse(res, 'Lead statistics fetched successfully', stats);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }
}

export default new LeadController();
