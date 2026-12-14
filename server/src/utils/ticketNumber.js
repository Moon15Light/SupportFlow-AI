import prisma from '../config/prisma.js';

/**
 * Atomically increments the ticket counter so concurrent ticket creations
 * always receive a unique, human-friendly number (SF-1001, SF-1002 …).
 */
export async function nextTicketNumber() {
  const counter = await prisma.counter.upsert({
    where: { key: 'ticket' },
    update: { value: { increment: 1 } },
    create: { key: 'ticket', value: 1001 },
    select: { value: true },
  });

  return counter.value;
}

export const formatTicketId = (ticketNumber) => `SF-${ticketNumber}`;

/** Parses "SF-1005" / "1005" → 1005 (returns null when not numeric). */
export const parseTicketNumber = (raw) => {
  if (raw === undefined || raw === null) return null;
  const digits = String(raw).replace(/^SF-/i, '').trim();
  if (!/^\d+$/.test(digits)) return null;
  return Number.parseInt(digits, 10);
};
