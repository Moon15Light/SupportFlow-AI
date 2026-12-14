/* Shared domain constants for the UI. Values must match the Prisma enums. */

export const STATUSES = [
  { value: 'Open', label: 'Open' },
  { value: 'InProgress', label: 'In Progress' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Closed', label: 'Closed' },
];

export const PRIORITIES = [
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
];

export const CATEGORIES = [
  { value: 'Billing', label: 'Billing' },
  { value: 'Technical', label: 'Technical' },
  { value: 'Account', label: 'Account' },
  { value: 'Delivery', label: 'Delivery' },
  { value: 'General', label: 'General' },
];

export const SENTIMENTS = [
  { value: 'Positive', label: 'Positive' },
  { value: 'Neutral', label: 'Neutral' },
  { value: 'Negative', label: 'Negative' },
];

export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label || value || '—';

export const ACTION_LABELS = {
  TICKET_CREATED: 'created ticket',
  TICKET_UPDATED: 'updated ticket',
  TICKET_DELETED: 'deleted ticket',
  TICKET_ASSIGNED: 'assigned ticket',
  TICKET_UNASSIGNED: 'unassigned ticket',
  STATUS_CHANGED: 'changed status',
  PRIORITY_CHANGED: 'changed priority',
  PRIORITY_OVERRIDDEN: 'overrode AI priority',
  AI_ANALYSIS_COMPLETED: 'AI analysis completed',
  AI_ANALYSIS_FAILED: 'AI analysis failed',
  AI_REPLY_GENERATED: 'generated AI reply',
  AI_REPLY_APPROVED: 'approved a reply',
  MESSAGE_ADDED: 'added a message',
  AGENT_CREATED: 'added an agent',
  AGENT_UPDATED: 'updated an agent',
  AGENT_DELETED: 'removed an agent',
};

export const PAGE_SIZE = 8;
