/**
 * SupportFlow AI — local development seed
 *
 * Creates an admin, a few agents, and a realistic set of tickets with
 * conversations and activity history spread across the last two weeks.
 *
 * ⚠️  Seed credentials are for LOCAL DEVELOPMENT ONLY.
 *     Never reuse them in production. Override via SEED_* env vars.
 *
 * Run:  npm run seed
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run demo seed script in production (NODE_ENV=production).');
  process.exit(1);
}

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@supportflow.ai';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
const AGENT_EMAIL = process.env.SEED_AGENT_EMAIL || 'agent@supportflow.ai';
const AGENT_PASSWORD = process.env.SEED_AGENT_PASSWORD || 'Agent@123';

const daysAgo = (n, hours = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(d.getHours() - hours);
  return d;
};

const USERS = [
  { name: 'Aarav Mehta', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'ADMIN' },
  { name: 'Priya Sharma', email: AGENT_EMAIL, password: AGENT_PASSWORD, role: 'AGENT' },
  { name: 'Rohan Iyer', email: 'rohan@supportflow.ai', password: AGENT_PASSWORD, role: 'AGENT' },
  { name: 'Sara Khan', email: 'sara@supportflow.ai', password: AGENT_PASSWORD, role: 'AGENT' },
];

/**
 * Ticket templates. `agentIndex` refers to USERS index (null = unassigned).
 * `ageDays` controls createdAt so charts show a realistic trend.
 */
const TICKETS = [
  {
    subject: 'Charged twice for the October invoice',
    customerName: 'Meera Nair', customerEmail: 'meera.nair@example.com',
    description:
      'Hi team, I was charged ₹4,999 twice on 3 October for the same invoice (#INV-2291). My bank shows two debits one minute apart. Please refund the duplicate charge as soon as possible — it has put my account in overdraft.',
    category: 'Billing', sentiment: 'Negative', priority: 'High', status: 'Open',
    agentIndex: null, ageDays: 0, hours: 3,
    aiReason: 'Customer reports a duplicate charge resulting in an overdraft — a payment failure requiring urgent attention.',
    messages: [
      { type: 'CUSTOMER', text: 'Hi team, I was charged ₹4,999 twice for invoice #INV-2291. Please refund the duplicate charge.' },
    ],
  },
  {
    subject: 'App crashes when exporting reports to CSV',
    customerName: 'Daniel Okafor', customerEmail: 'daniel.okafor@example.com',
    description:
      'Every time I try to export the monthly report as CSV the dashboard tab freezes and then the whole app crashes. This started after the latest update. I am on Chrome 130, macOS Sonoma. I need these reports for a board meeting on Friday.',
    category: 'Technical', sentiment: 'Negative', priority: 'High', status: 'InProgress',
    agentIndex: 1, ageDays: 1, hours: 5,
    aiReason: 'Reproducible crash in a core workflow (CSV export) blocking a time-sensitive business need.',
    messages: [
      { type: 'CUSTOMER', text: 'App crashes when exporting CSV reports since the latest update.' },
      { type: 'AGENT', text: 'Thanks for reporting this, Daniel. Could you confirm whether the freeze happens on the “Export” click or while the file is generating?', agentIndex: 1 },
      { type: 'AI', text: 'Hi Daniel,\n\nThank you for flagging this, and I am sorry the export is disrupting your reporting. We have logged the crash with our engineering team as a high-priority issue.\n\nAs a next step, could you confirm whether the app freezes immediately after you click “Export” or while the file is being generated? In the meantime, you can generate the same report using “Scheduled Reports” under Reports → Automations.\n\nWe will keep you updated on the fix.\n\nBest regards,\nSupportFlow Team', approved: false },
    ],
  },
  {
    subject: 'Cannot reset password — reset email never arrives',
    customerName: 'Sofia Alvarez', customerEmail: 'sofia.alvarez@example.com',
    description:
      'I have tried resetting my password four times this morning and the reset email never arrives. I have checked spam and promotions folders. I am locked out of my account and my team is waiting on an approval from me.',
    category: 'Account', sentiment: 'Negative', priority: 'High', status: 'Pending',
    agentIndex: 2, ageDays: 2, hours: 1,
    aiReason: 'Account access blocked; customer locked out with a business dependency — urgent.',
    messages: [
      { type: 'CUSTOMER', text: 'Password reset emails are not arriving and I am locked out.' },
      { type: 'AGENT', text: 'Hi Sofia — I have triggered a manual verification for your account. Could you confirm the email domain your account is registered under?', agentIndex: 2 },
    ],
  },
  {
    subject: 'Order #88214 has been “in transit” for 9 days',
    customerName: 'Kunal Verma', customerEmail: 'kunalk.verma@example.com',
    description:
      'My order #88214 was supposed to arrive in 3 days but the tracking page has said “in transit” for nine days now. Could you please check with the courier and let me know when it will actually be delivered?',
    category: 'Delivery', sentiment: 'Neutral', priority: 'Medium', status: 'Open',
    agentIndex: null, ageDays: 3, hours: 2,
    aiReason: 'Delayed delivery enquiry with no immediate urgency, but needs follow-up with the courier.',
    messages: [
      { type: 'CUSTOMER', text: 'Order #88214 has shown “in transit” for nine days. When will it be delivered?' },
    ],
  },
  {
    subject: 'How do I add a second workspace to my plan?',
    customerName: 'Hannah Weiss', customerEmail: 'hannah.weiss@example.com',
    description:
      'We love the product and would like to add a second workspace for our European team. Is that included in the Business plan, or do we need a separate subscription? Also, can billing be split across two cost centres?',
    category: 'General', sentiment: 'Positive', priority: 'Low', status: 'Resolved',
    agentIndex: 1, ageDays: 4, hours: 6,
    aiReason: 'General pre-sales question about plan features and billing; non-urgent and positive in tone.',
    messages: [
      { type: 'CUSTOMER', text: 'Can we add a second workspace for our European team on the Business plan?' },
      { type: 'AGENT', text: 'Hi Hannah — great to hear you are enjoying SupportFlow! The Business plan includes up to three workspaces, and you can split billing across cost centres under Billing → Invoice settings. Let me know if you would like a short walkthrough.', agentIndex: 1 },
      { type: 'CUSTOMER', text: 'That answers everything, thank you so much for the quick reply!' },
    ],
  },
  {
    subject: 'Invoice PDF shows the wrong company address',
    customerName: 'Tomasz Nowak', customerEmail: 't.nowak@example.com',
    description:
      'Our latest invoice PDF still shows our old office address. Our finance team needs the correct address for tax filing. Could you update the billing profile and reissue the invoice?',
    category: 'Billing', sentiment: 'Neutral', priority: 'Medium', status: 'InProgress',
    agentIndex: 3, ageDays: 5, hours: 4,
    aiReason: 'Billing document correction needed for tax filing — requires attention but not urgent.',
    messages: [
      { type: 'CUSTOMER', text: 'The invoice PDF shows our old office address. Can you reissue it?' },
      { type: 'AGENT', text: 'Thanks Tomasz — I have updated the billing profile. I am checking with finance whether the October invoice can be reissued.', agentIndex: 3 },
    ],
  },
  {
    subject: 'Two-factor authentication codes rejected',
    customerName: 'Aisha Bello', customerEmail: 'aisha.bello@example.com',
    description:
      'The 6-digit code from my authenticator app is being rejected with “invalid code”. My phone clock is set to automatic. I cannot log in at all and this is blocking my whole team.',
    category: 'Account', sentiment: 'Negative', priority: 'High', status: 'Resolved',
    agentIndex: 2, ageDays: 6, hours: 2,
    aiReason: '2FA lockout blocking an entire team; urgent security/account access issue.',
    messages: [
      { type: 'CUSTOMER', text: 'My 2FA codes are rejected and I cannot log in.' },
      { type: 'AGENT', text: 'Hi Aisha — I have reset your 2FA enrolment after verifying your identity. You will receive a new QR code by email; please re-enrol and let me know if the codes are accepted.', agentIndex: 2 },
      { type: 'CUSTOMER', text: 'It worked, thank you for the fast help!' },
    ],
  },
  {
    subject: 'Integration with Slack stopped posting notifications',
    customerName: 'Lucas Martin', customerEmail: 'lucas.martin@example.com',
    description:
      'Our Slack integration was posting new ticket alerts until yesterday, and now nothing arrives in the channel. I have re-authorised the app twice. The channel is still listed as connected in settings.',
    category: 'Technical', sentiment: 'Neutral', priority: 'Medium', status: 'Open',
    agentIndex: 1, ageDays: 7, hours: 3,
    aiReason: 'Integration regression affecting notifications; requires investigation, not immediately urgent.',
    messages: [
      { type: 'CUSTOMER', text: 'Slack notifications stopped arriving yesterday even after re-authorising.' },
    ],
  },
  {
    subject: 'Request to delete my account and all data',
    customerName: 'Elena Petrova', customerEmail: 'elena.petrova@example.com',
    description:
      'I would like to close my account and have all my personal data deleted in line with your privacy policy. Please confirm the process and how long it takes.',
    category: 'Account', sentiment: 'Neutral', priority: 'Medium', status: 'Pending',
    agentIndex: 3, ageDays: 8, hours: 1,
    aiReason: 'Data deletion request with compliance implications — needs a considered follow-up.',
    messages: [
      { type: 'CUSTOMER', text: 'Please delete my account and personal data. What is the process?' },
      { type: 'AGENT', text: 'Hi Elena — I have logged your deletion request. Our privacy team will confirm in writing within 48 hours before any data is removed.', agentIndex: 3 },
    ],
  },
  {
    subject: 'Wrong item delivered — received a phone case instead of a charger',
    customerName: 'Rahul Desai', customerEmail: 'rahul.desai@example.com',
    description:
      'I ordered a 65W USB-C charger but received a phone case in the parcel. The packing slip inside has my order number but the wrong item. Please arrange a replacement or refund.',
    category: 'Delivery', sentiment: 'Negative', priority: 'Medium', status: 'Resolved',
    agentIndex: 2, ageDays: 9, hours: 5,
    aiReason: 'Wrong item fulfilled; customer is unhappy but issue is recoverable via replacement.',
    messages: [
      { type: 'CUSTOMER', text: 'I received a phone case instead of the charger I ordered.' },
      { type: 'AGENT', text: 'Sorry about that, Rahul! I have raised a free replacement for the 65W charger and emailed you a prepaid return label for the incorrect item.', agentIndex: 2 },
    ],
  },
  {
    subject: 'Bulk import fails on rows with empty “Company” field',
    customerName: 'Grace Kim', customerEmail: 'grace.kim@example.com',
    description:
      'When I import contacts from CSV, any row where the Company column is blank causes the entire import to fail with a generic error. Could the importer skip optional blank fields instead?',
    category: 'Technical', sentiment: 'Neutral', priority: 'Low', status: 'Open',
    agentIndex: null, ageDays: 10, hours: 2,
    aiReason: 'Feature/bug report on CSV import validation; non-urgent.',
    messages: [
      { type: 'CUSTOMER', text: 'CSV import fails when the Company field is blank.' },
    ],
  },
  {
    subject: 'Subscription auto-renewed without warning',
    customerName: 'Oliver Bennett', customerEmail: 'oliver.bennett@example.com',
    description:
      'Our annual plan renewed automatically yesterday and we were not notified beforehand. We had planned to downgrade. Is there any possibility of cancelling the renewal and getting a refund?',
    category: 'Billing', sentiment: 'Negative', priority: 'High', status: 'Closed',
    agentIndex: 3, ageDays: 11, hours: 7,
    aiReason: 'Unexpected charge on an annual renewal; customer requests refund — sensitive billing issue.',
    messages: [
      { type: 'CUSTOMER', text: 'Our annual plan auto-renewed without notice. Can we cancel and get a refund?' },
      { type: 'AGENT', text: 'Hi Oliver — I have escalated this to our billing team for review. They will contact you within one business day regarding the cancellation request.', agentIndex: 3 },
      { type: 'CUSTOMER', text: 'The team reached out and processed it. Appreciate the help.' },
    ],
  },
  {
    subject: 'Dashboard loading slowly for large ticket volumes',
    customerName: 'Ines Duarte', customerEmail: 'ines.duarte@example.com',
    description:
      'Our dashboard takes roughly 15 seconds to load now that we have more than 10,000 tickets. Is there anything we can do to speed it up?',
    category: 'Technical', sentiment: 'Neutral', priority: 'Medium', status: 'InProgress',
    agentIndex: 1, ageDays: 12, hours: 1,
    aiReason: 'Performance degradation at scale; needs investigation but does not block work.',
    messages: [
      { type: 'CUSTOMER', text: 'Dashboard is slow with 10k+ tickets. Can we speed it up?' },
      { type: 'AGENT', text: 'Hi Ines — we are profiling large-account dashboards now and will share optimisation options shortly.', agentIndex: 1 },
    ],
  },
  {
    subject: 'Question about GST invoice for our Indian entity',
    customerName: 'Farhan Qureshi', customerEmail: 'farhan.q@example.com',
    description:
      'Could you confirm whether invoices for our Indian entity include GST and our GSTIN? Our accounts team needs this for input credit.',
    category: 'Billing', sentiment: 'Neutral', priority: 'Low', status: 'Resolved',
    agentIndex: 3, ageDays: 13, hours: 4,
    aiReason: 'Straightforward billing/tax question; low urgency.',
    messages: [
      { type: 'CUSTOMER', text: 'Do invoices include GST and our GSTIN?' },
      { type: 'AGENT', text: 'Yes — once a GSTIN is added under Billing → Tax details, all future invoices include GST and your GSTIN automatically.', agentIndex: 3 },
    ],
  },
];

async function main() {
  console.log('🌱  Seeding SupportFlow AI…');

  // 1. Users (upsert so re-running the seed never duplicates accounts)
  const users = [];
  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 12);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role },
      create: { name: u.name, email: u.email, passwordHash, role: u.role },
    });
    users.push(user);
  }
  console.log(`   ✓ ${users.length} users ready`);

  // 2. Reset demo data (idempotent seed)
  await prisma.ticketMessage.deleteMany({});
  await prisma.activityLog.deleteMany({});
  await prisma.ticket.deleteMany({});

  // 3. Tickets + messages + activity
  let ticketNumber = 1000;
  let messageCount = 0;

  for (const t of TICKETS) {
    ticketNumber += 1;
    const createdAt = daysAgo(t.ageDays, t.hours);
    const updatedAt = daysAgo(Math.max(0, t.ageDays - 1), 0);
    const assignee = t.agentIndex === null || t.agentIndex === undefined ? null : users[t.agentIndex];
    const creator = users[0];

    const ticket = await prisma.ticket.create({
      data: {
        ticketNumber,
        subject: t.subject,
        customerName: t.customerName,
        customerEmail: t.customerEmail,
        description: t.description,
        category: t.category,
        sentiment: t.sentiment,
        priority: t.priority,
        status: t.status,
        aiReason: t.aiReason,
        aiAnalysisStatus: 'COMPLETED',
        aiAnalyzedAt: createdAt,
        ...(assignee ? { assignedToUser: { connect: { id: assignee.id } } } : {}),
        createdByUser: { connect: { id: creator.id } },
        createdAt,
        updatedAt,
      },
    });

    let offsetMinutes = 0;
    for (const m of t.messages) {
      offsetMinutes += 25;
      const sentAt = new Date(createdAt.getTime() + offsetMinutes * 60_000);
      const isAi = m.type === 'AI';

      await prisma.ticketMessage.create({
        data: {
          ticket: { connect: { id: ticket.id } },
          ...(m.agentIndex !== undefined ? { sender: { connect: { id: users[m.agentIndex].id } } } : {}),
          senderType: m.type,
          message: m.text,
          isAiGenerated: isAi,
          isApproved: isAi ? Boolean(m.approved) : true,
          createdAt: sentAt,
        },
      });
      messageCount += 1;

      if (isAi) {
        await prisma.ticket.update({
          where: { id: ticket.id },
          data: { aiSuggestedReply: m.text, aiReplyGeneratedAt: sentAt },
        });
      }
    }

    // Activity timeline
    const activity = [
      { action: 'TICKET_CREATED', details: `${creator.name} created ticket SF-${ticketNumber}`, userId: creator.id, at: createdAt },
      { action: 'AI_ANALYSIS_COMPLETED', details: `AI classified as ${t.category} · ${t.priority} priority · ${t.sentiment} sentiment`, userId: creator.id, at: new Date(createdAt.getTime() + 4_000) },
    ];
    if (assignee) {
      activity.push({
        action: 'TICKET_ASSIGNED',
        details: `${creator.name} assigned ticket to ${assignee.name}`,
        userId: creator.id,
        at: new Date(createdAt.getTime() + 120_000),
      });
    }
    if (t.status !== 'Open') {
      const label = { InProgress: 'In Progress', Pending: 'Pending', Resolved: 'Resolved', Closed: 'Closed' }[t.status];
      activity.push({
        action: 'STATUS_CHANGED',
        details: `${assignee?.name || creator.name} changed status to ${label}`,
        userId: (assignee || creator).id,
        at: new Date(createdAt.getTime() + 3_600_000),
      });
    }
    if (t.messages.some((m) => m.type === 'AI')) {
      activity.push({
        action: 'AI_REPLY_GENERATED',
        details: `${assignee?.name || creator.name} generated an AI reply suggestion — awaiting human approval`,
        userId: (assignee || creator).id,
        at: new Date(createdAt.getTime() + 5_400_000),
      });
    }

    for (const a of activity) {
      await prisma.activityLog.create({
        data: {
          ticket: { connect: { id: ticket.id } },
          user: { connect: { id: a.userId } },
          action: a.action,
          details: a.details,
          createdAt: a.at,
        },
      });
    }
  }

  // Persist the counter so the next ticket created via the API is SF-1015
  await prisma.counter.upsert({
    where: { key: 'ticket' },
    update: { value: ticketNumber },
    create: { key: 'ticket', value: ticketNumber },
  });

  console.log(`   ✓ ${TICKETS.length} tickets, ${messageCount} messages, ${TICKETS.length * 3} activity entries`);
  console.log('\n✅  Seed complete.\n');
  console.log('   Demo credentials (local development ONLY):');
  console.log(`   ADMIN  ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log(`   AGENT  ${AGENT_EMAIL} / ${AGENT_PASSWORD}`);
  console.log('   Other agents: rohan@supportflow.ai, sara@supportflow.ai (same agent password)\n');
}

main()
  .catch((error) => {
    console.error('❌  Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
