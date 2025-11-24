import { Router } from 'express';
import { body } from 'express-validator';
import leadController from '../controllers/leadController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Create lead validation
const createLeadValidation = [
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('source')
    .isIn(['whatsapp', 'website', 'webapp'])
    .withMessage('Invalid source'),
  body('budget').optional().isNumeric().withMessage('Budget must be a number'),
];

// Get all leads
router.get('/', leadController.getAllLeads);

// Get lead statistics
router.get('/stats', leadController.getLeadStats);

// Get single lead
router.get('/:id', leadController.getLeadById);

// Create lead
router.post(
  '/',
  createLeadValidation,
  validate,
  leadController.createLead
);

// Update lead
router.patch('/:id', leadController.updateLead);

// Delete lead (admin only)
router.delete('/:id', authorize('admin'), leadController.deleteLead);

export default router;