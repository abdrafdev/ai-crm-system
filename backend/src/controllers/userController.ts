import { Response, NextFunction } from 'express';
import userService from '../services/userService';
import { successResponse, errorResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

class UserController {
  async getAllUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { role } = req.query;
      const users = await userService.getAllUsers(role as string);

      return successResponse(res, 'Users fetched successfully', users);
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }

  async getUserById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = await userService.getUserById(id);

      return successResponse(res, 'User fetched successfully', user);
    } catch (error: any) {
      return errorResponse(res, error.message, 404);
    }
  }

  async updateUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const data = req.body;

      const user = await userService.updateUser(id, data);

      return successResponse(res, 'User updated successfully', user);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await userService.deleteUser(id);

      return successResponse(res, result.message);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async changePassword(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { newPassword } = req.body;
      
      if (!req.user) {
        return errorResponse(res, 'User not authenticated', 401);
      }

      const result = await userService.changePassword(
        req.user.userId,
        newPassword
      );

      return successResponse(res, result.message);
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }
}

export default new UserController();