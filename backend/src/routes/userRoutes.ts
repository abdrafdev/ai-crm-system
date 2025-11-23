import { Router } from 'express';
import { body } from 'express-validator';
import userController from '../controllers/userController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get all users (admin only)
router.get('/', authorize('admin'), userController.getAllUsers);

// Get user by ID
router.get('/:id', userController.getUserById);

// Update user (admin only)
router.patch(
  '/:id',
  authorize('admin'),
  [
    body('name').optional().trim().notEmpty(),
    body('email').optional().isEmail(),
    body('role')
      .optional()
      .isIn(['admin', 'agent', 'sales', 'support', 'viewer']),
  ],
  validate,
  userController.updateUser
);

// Delete user (admin only)
router.delete('/:id', authorize('admin'), userController.deleteUser);

// Change password
router.post(
  '/change-password',
  [
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  validate,
  userController.changePassword
);

export default router;