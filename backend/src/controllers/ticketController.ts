import { Response, NextFunction } from 'express';
import ticketService from '../services/ticketService';
import { successResponse, errorResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

class TicketController {
  async createTicket(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const ticket = await ticketService.createTicket(data);

      return successResponse(res, 'Ticket created successfully', ticket, 201);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async getAllTickets(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { status, priority, category, assignedTo } = req.query;

      // If user is not admin/support, only show their assigned tickets
      let filterAssignedTo: string | undefined = assignedTo as string | undefined;
      if (
        req.user?.role !== 'admin' &&
        req.user?.role !== 'support' &&
        !assignedTo
      ) {
        if (!req.user?.userId) {
          return errorResponse(res, 'User ID not found', 400);
        }
        filterAssignedTo = req.user.userId;
      }

      const tickets = await ticketService.getAllTickets({
        status: status as string | undefined,
        priority: priority as string | undefined,
        category: category as string | undefined,
        assignedTo: filterAssignedTo,
      });

      return successResponse(res, 'Tickets fetched successfully', tickets);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async getTicketById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const ticket = await ticketService.getTicketById(id);

      return successResponse(res, 'Ticket fetched successfully', ticket);
    } catch (error: any) {
      return errorResponse(res, error.message, 404);
    }
  }

  async updateTicket(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const data = req.body;

      const ticket = await ticketService.updateTicket(id, data);

      return successResponse(res, 'Ticket updated successfully', ticket);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async resolveTicket(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const ticket = await ticketService.resolveTicket(id);

      return successResponse(res, 'Ticket resolved successfully', ticket);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async deleteTicket(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await ticketService.deleteTicket(id);

      return successResponse(res, result.message);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async getTicketStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      // If not admin or support, show only their stats
      const userId =
        req.user?.role === 'admin' || req.user?.role === 'support'
          ? undefined
          : req.user?.userId;

      if (req.user?.role !== 'admin' && req.user?.role !== 'support' && !userId) {
        return errorResponse(res, 'User ID not found', 400);
      }

      const stats = await ticketService.getTicketStats(userId);

      return successResponse(
        res,
        'Ticket statistics fetched successfully',
        stats
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }
}

export default new TicketController();
