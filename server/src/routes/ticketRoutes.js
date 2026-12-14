import { Router } from 'express';
import * as tickets from '../controllers/ticketController.js';
import * as activity from '../controllers/activityController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTicketSchema, updateTicketSchema, assignTicketSchema, statusSchema, prioritySchema,
  createMessageSchema, listTicketsQuerySchema, ticketIdParamSchema,
} from '../validators/ticketValidators.js';

const router = Router();

// Every ticket route requires authentication
router.use(authenticate);

router.get('/', validate({ query: listTicketsQuerySchema }), asyncHandler(tickets.listTickets));
router.post('/', validate({ body: createTicketSchema }), asyncHandler(tickets.createTicket));

router.get('/:id', validate({ params: ticketIdParamSchema }), asyncHandler(tickets.getTicket));
router.put('/:id', validate({ params: ticketIdParamSchema, body: updateTicketSchema }), asyncHandler(tickets.updateTicket));
router.delete('/:id', requireAdmin, validate({ params: ticketIdParamSchema }), asyncHandler(tickets.deleteTicket));

router.patch('/:id/assign', validate({ params: ticketIdParamSchema, body: assignTicketSchema }), asyncHandler(tickets.assignTicket));
router.patch('/:id/status', validate({ params: ticketIdParamSchema, body: statusSchema }), asyncHandler(tickets.updateStatus));
router.patch('/:id/priority', validate({ params: ticketIdParamSchema, body: prioritySchema }), asyncHandler(tickets.updatePriority));

router.get('/:id/messages', validate({ params: ticketIdParamSchema }), asyncHandler(tickets.listMessages));
router.post('/:id/messages', validate({ params: ticketIdParamSchema, body: createMessageSchema }), asyncHandler(tickets.addMessage));

router.get('/:id/activity', validate({ params: ticketIdParamSchema }), asyncHandler(activity.ticketActivity));

export default router;
