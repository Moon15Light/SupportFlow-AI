import { Router } from 'express';
import * as ai from '../controllers/aiController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { ticketIdParamSchema, approveReplySchema } from '../validators/ticketValidators.js';

const router = Router();

router.use(authenticate);

router.post('/analyze/:id', aiLimiter, validate({ params: ticketIdParamSchema }), asyncHandler(ai.analyzeTicket));
router.post('/generate-reply/:id', aiLimiter, validate({ params: ticketIdParamSchema }), asyncHandler(ai.generateReply));
router.post('/approve-reply/:id', validate({ params: ticketIdParamSchema, body: approveReplySchema }), asyncHandler(ai.approveReply));
router.get('/status', asyncHandler(ai.getAiStatus));

export default router;
