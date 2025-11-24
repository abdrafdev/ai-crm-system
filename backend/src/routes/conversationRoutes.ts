import { Router } from 'express';
import { body } from 'express-validator';
import conversationController from '../controllers/conversationController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Create conversation validation
const createConversationValidation = [
  body('customerPhone').trim().notEmpty().withMessage('Phone is required'),
  body('channel')
    .isIn(['whatsapp', 'website', 'webapp'])
    .withMessage('Invalid channel'),
];

// Create message validation
const createMessageValidation = [
  body('conversationId').trim().notEmpty().withMessage('Conversation ID is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('senderType')
    .isIn(['customer', 'ai', 'agent'])
    .withMessage('Invalid sender type'),
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('channel')
    .isIn(['whatsapp', 'website', 'webapp'])
    .withMessage('Invalid channel'),
];

// Get all conversations
router.get('/', conversationController.getAllConversations);

// Search conversations
router.get('/search', conversationController.searchConversations);

// Get conversation statistics
router.get('/stats', conversationController.getConversationStats);

// Get single conversation
router.get('/:id', conversationController.getConversationById);

// Create conversation
router.post(
  '/',
  createConversationValidation,
  validate,
  conversationController.createConversation
);

// Close conversation
router.post('/:id/close', conversationController.closeConversation);

// Create message
router.post(
  '/message',
  createMessageValidation,
  validate,
  conversationController.createMessage
);

export default router;