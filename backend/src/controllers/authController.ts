import { Response, NextFunction } from 'express';
import authService from '../services/authService';
import { successResponse, errorResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

class AuthController {
  async register(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { name, email, password, role } = req.body;

      const result = await authService.register({
        name,
        email,
        password,
        role,
      });

      return successResponse(
        res,
        'User registered successfully',
        result,
        201
      );
    } catch (error: any) {
      return errorResponse(res, error.message, 400);
    }
  }

  async login(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      const result = await authService.login({ email, password });

      return successResponse(res, 'Login successful', result);
    } catch (error: any) {
      return errorResponse(res, error.message, 401);
    }
  }

  async getProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return errorResponse(res, 'User not authenticated', 401);
      }

      const profile = await authService.getProfile(req.user.userId);

      return successResponse(res, 'Profile fetched successfully', profile);
    } catch (error: any) {
      return errorResponse(res, error.message, 404);
    }
  }

  async logout(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      // In JWT, logout is handled client-side by removing the token
      // Optionally, you can add token blacklisting here

      return successResponse(res, 'Logout successful');
    } catch (error: any) {
      return errorResponse(res, error.message, 500);
    }
  }
}

export default new AuthController();