import { Router } from 'express';
import { body } from 'express-validator';
import knowledgeBaseController from '../controllers/knowledgeBaseController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

const createKnowledgeValidation = [
  body('question').trim().notEmpty().withMessage('Question is required'),
  body('answer').trim().notEmpty().withMessage('Answer is required'),
];

// Get all knowledge
router.get('/', knowledgeBaseController.getAllKnowledge);

// Search knowledge
router.get('/search', knowledgeBaseController.searchKnowledge);

// Create knowledge (admin only)
router.post(
  '/',
  authorize('admin'),
  createKnowledgeValidation,
  validate,
  knowledgeBaseController.createKnowledge
);

// Update knowledge (admin only)
router.patch('/:id', authorize('admin'), knowledgeBaseController.updateKnowledge);

// Delete knowledge (admin only)
router.delete('/:id', authorize('admin'), knowledgeBaseController.deleteKnowledge);

export default router;