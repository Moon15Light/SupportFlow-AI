import { Router } from 'express';
import * as agents from '../controllers/agentController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { z } from 'zod';
import { createAgentSchema } from '../validators/authValidators.js';

const router = Router();

const idParam = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier') });
const updateAgentSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(['ADMIN', 'AGENT']).optional(),
}).refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });

router.use(authenticate);

// Any authenticated user can list agents (needed for assignment dropdowns)
router.get('/', asyncHandler(agents.listAgents));

router.post('/', requireAdmin, validate({ body: createAgentSchema }), asyncHandler(agents.createAgent));
router.put('/:id', requireAdmin, validate({ params: idParam, body: updateAgentSchema }), asyncHandler(agents.updateAgent));
router.delete('/:id', requireAdmin, validate({ params: idParam }), asyncHandler(agents.deleteAgent));

export default router;
