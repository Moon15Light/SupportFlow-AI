import { z } from 'zod';

export const CATEGORIES = ['Billing', 'Technical', 'Account', 'Delivery', 'General'];
export const SENTIMENTS = ['Positive', 'Neutral', 'Negative'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const STATUSES = ['Open', 'InProgress', 'Pending', 'Resolved', 'Closed'];

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(140),
  customerName: z.string().trim().min(2, 'Customer name is required').max(80),
  customerEmail: z.string().trim().toLowerCase().email('Enter a valid customer email'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  category: z.enum(CATEGORIES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  status: z.enum(STATUSES).optional(),
  assignedTo: objectId.nullable().optional(),
  runAiAnalysis: z.boolean().optional(),
});

export const updateTicketSchema = z
  .object({
    subject: z.string().trim().min(3).max(140).optional(),
    customerName: z.string().trim().min(2).max(80).optional(),
    customerEmail: z.string().trim().toLowerCase().email().optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    category: z.enum(CATEGORIES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    sentiment: z.enum(SENTIMENTS).optional(),
    status: z.enum(STATUSES).optional(),
    assignedTo: objectId.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field must be provided' });

export const assignTicketSchema = z.object({
  assignedTo: objectId.nullable(),
});

export const statusSchema = z.object({
  status: z.enum(STATUSES),
});

export const prioritySchema = z.object({
  priority: z.enum(PRIORITIES),
});

export const createMessageSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(5000),
});

export const approveReplySchema = z.object({
  messageId: objectId.optional(),
  reply: z.string().trim().min(1).max(5000).optional(),
}).refine((data) => data.messageId || data.reply, {
  message: 'Provide either a messageId to approve or the final reply text',
});

export const listTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional(),
  status: z.union([z.enum(STATUSES), z.literal('all')]).optional(),
  priority: z.union([z.enum(PRIORITIES), z.literal('all')]).optional(),
  category: z.union([z.enum(CATEGORIES), z.literal('all')]).optional(),
  sentiment: z.union([z.enum(SENTIMENTS), z.literal('all')]).optional(),
  assignedTo: z.union([objectId, z.literal('me'), z.literal('unassigned'), z.literal('all')]).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'priority', 'status']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const ticketIdParamSchema = z.object({
  id: objectId,
});
