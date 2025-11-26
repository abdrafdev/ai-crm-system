import { Router } from 'express';
import { body } from 'express-validator';
import widgetController from '../controllers/widgetController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validator';

const router = Router();

// Public endpoints (no auth for customer widget)
router.post(
  '/message',
  [
    body('phone').trim().notEmpty().withMessage('Phone is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
  ],
  validate,
  widgetController.sendMessage
);

router.get('/conversation', widgetController.getConversation);

// Agent endpoints (requires auth)
router.post(
  '/agent-message',
  authenticate,
  [
    body('conversationId').trim().notEmpty().withMessage('Conversation ID is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
  ],
  validate,
  widgetController.sendAgentMessage
);

export default router;