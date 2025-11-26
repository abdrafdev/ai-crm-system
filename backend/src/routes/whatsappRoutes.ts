import { Router } from 'express';
import { body } from 'express-validator';
import whatsappController from '../controllers/whatsappController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validator';

const router = Router();

// Webhook verification (no auth required)
router.get('/webhook', whatsappController.verifyWebhook.bind(whatsappController));

// Webhook handler (no auth required)
router.post('/webhook', whatsappController.handleWebhook.bind(whatsappController));

// Manual send message (requires auth)
router.post(
  '/send',
  authenticate,
  [
    body('to').trim().notEmpty().withMessage('Phone number is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
  ],
  validate,
  whatsappController.sendMessage.bind(whatsappController)
);

export default router;
