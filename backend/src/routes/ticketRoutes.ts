import { Router } from 'express';
import { body } from 'express-validator';
import ticketController from '../controllers/ticketController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Create ticket validation
const createTicketValidation = [
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('issue').trim().notEmpty().withMessage('Issue is required'),
  body('email').optional().isEmail().withMessage('Valid email required'),
];

// Get all tickets
router.get('/', ticketController.getAllTickets);

// Get ticket statistics
router.get('/stats', ticketController.getTicketStats);

// Get single ticket
router.get('/:id', ticketController.getTicketById);

// Create ticket
router.post(
  '/',
  createTicketValidation,
  validate,
  ticketController.createTicket
);

// Update ticket
router.patch('/:id', ticketController.updateTicket);

// Resolve ticket
router.post('/:id/resolve', ticketController.resolveTicket);

// Delete ticket (admin only)
router.delete('/:id', authorize('admin'), ticketController.deleteTicket);

export default router;