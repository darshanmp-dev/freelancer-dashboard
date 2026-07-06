/**
 * Multi-user seed data generator.
 *
 * Generates 12 realistic freelancer accounts, each with their own
 * full business data set (clients, projects, tasks, etc.), plus
 * conversations between users.
 *
 * All records include `ownerId` so data is isolated per user.
 * The generator is deterministic (seeded random) so re-seeding
 * produces the same data.
 *
 * SRP: This module ONLY generates data. It doesn't persist it —
 * that's the caller's job (seed.ts calls createMany on each repo).
 */

import type {
  User, Client, Project, Task, TimeEntry, Invoice, Expense, Lead,
  Meeting, CalendarEvent, Note, KbArticle, Goal, NotificationItem,
  FileItem, Payment, Contract, Conversation, DirectMessage,
} from '@/lib/types'
import type { NewEntity } from '@/lib/db/repository'

// ---------- Seeded random (deterministic) ----------
let _seed = 42
function rand(): number {
  _seed = (_seed * 16807) % 2147483647
  return _seed / 2147483647
}
function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)]
}
function pickN<T>(arr: T[], n: number): T[] {
  const copy = [...arr]
  const result: T[] = []
  for (let i = 0; i < n && copy.length > 0; i++) {
    result.push(copy.splice(Math.floor(rand() * copy.length), 1)[0])
  }
  return result
}
function randDate(daysBack: number): string {
  const d = new Date()
  d.setDate(d.getDate() - randInt(0, daysBack))
  return d.toISOString().split('T')[0]
}
function randFutureDate(daysAhead: number): string {
  const d = new Date()
  d.setDate(d.getDate() + randInt(1, daysAhead))
  return d.toISOString().split('T')[0]
}

// ---------- 12 freelancer profiles ----------
const PROFILES = [
  { fullName: 'Alex Chen', username: 'alexchen', email: 'alex@chen.dev', profession: 'Full Stack Developer', bio: 'Building web apps with React, Node, and everything in between.', avatar: 'oklch(0.55 0.12 145)' },
  { fullName: 'Sarah Williams', username: 'sarahw', email: 'sarah@williamsux.com', profession: 'Frontend Developer', bio: 'Pixel-perfect React interfaces with a passion for accessibility.', avatar: 'oklch(0.65 0.13 25)' },
  { fullName: 'James Okoro', username: 'jokoro', email: 'james@okorobackend.io', profession: 'Backend Developer', bio: 'APIs, databases, and infrastructure that scales.', avatar: 'oklch(0.55 0.1 230)' },
  { fullName: 'Lisa Park', username: 'lisapark', email: 'lisa@parkmobile.dev', profession: 'Mobile App Developer', bio: 'iOS and Android apps with React Native and Flutter.', avatar: 'oklch(0.6 0.11 70)' },
  { fullName: 'Mira Shah', username: 'mirashah', email: 'mira@studiomira.co', profession: 'UI/UX Designer', bio: 'Brand & web designer creating calm, productive interfaces.', avatar: 'oklch(0.5 0.08 300)' },
  { fullName: 'David Kumar', username: 'davidk', email: 'david@kumardesign.studio', profession: 'Product Designer', bio: 'End-to-end product design from research to prototype.', avatar: 'oklch(0.65 0.14 340)' },
  { fullName: 'Emma Larsson', username: 'emmal', email: 'emma@larsson.graphics', profession: 'Graphic Designer', bio: 'Logos, print, and visual identities that tell stories.', avatar: 'oklch(0.6 0.1 200)' },
  { fullName: 'Carlos Mendez', username: 'carlosm', email: 'carlos@motionmendez.com', profession: 'Motion Designer', bio: 'Bringing brands to life with animation and motion graphics.', avatar: 'oklch(0.55 0.1 150)' },
  { fullName: 'Nina Patel', username: 'ninapatel', email: 'nina@patelvideo.co', profession: 'Video Editor', bio: 'Corporate videos, social content, and documentaries.', avatar: 'oklch(0.55 0.15 20)' },
  { fullName: 'Tom Bradley', username: 'tombrad', email: 'tom@bradleywrites.com', profession: 'Content Writer', bio: 'SEO content, copywriting, and technical documentation.', avatar: 'oklch(0.6 0.08 90)' },
  { fullName: 'Aisha Rahman', username: 'aishar', email: 'aisha@rahmanseo.io', profession: 'SEO Specialist', bio: 'Technical SEO, content strategy, and analytics.', avatar: 'oklch(0.5 0.1 280)' },
  { fullName: 'Max Vogel', username: 'maxvogel', email: 'max@vogelmarketing.de', profession: 'Digital Marketing Consultant', bio: 'Growth strategy, paid ads, and marketing automation.', avatar: 'oklch(0.6 0.13 160)' },
]

const COMPANY_NAMES = ['Studio', 'Labs', 'Co', 'Digital', 'Agency', 'Group', 'Works', 'Collective', 'Partners', 'House']
const FIRST_NAMES = ['Daniel', 'Aiko', 'Lucas', 'Priya', 'Marcus', 'Sofia', 'Erik', 'Amara', 'Oliver', 'Yuki', 'Helena', 'Raj', 'Ingrid', 'Tom', 'Sara', 'Ben', 'Maya', 'Leo', 'Zoe', 'Jack', 'Emma', 'Noah', 'Lily', 'Sam', 'Grace', 'Henry', 'Ruby', 'Theo']
const LAST_NAMES = ['Reyes', 'Tanaka', 'Moreau', 'Nair', 'Holloway', 'Castellano', 'Lindqvist', 'Okafor', 'Smith', 'Watanabe', 'Vos', 'Patel', 'Karlsson', 'Becker', 'Lee', 'Garcia', 'Rossi', 'Muller', 'Chen', 'Johnson', 'Kim', 'Brown', 'Singh', 'Cohen']
const CITIES = ['San Francisco, US', 'New York, US', 'London, UK', 'Paris, FR', 'Tokyo, JP', 'Berlin, DE', 'Sydney, AU', 'Toronto, CA', 'Bangalore, IN', 'Amsterdam, NL', 'Singapore, SG', 'Dubai, AE']
const TAGS_POOL = ['design', 'web', 'mobile', 'branding', 'consulting', 'retainer', 'saas', 'healthcare', 'education', 'finance', 'restaurant', 'packaging', 'marketing', 'seo', 'video']
const PROJECT_NAMES = ['Brand System', 'Website Redesign', 'Mobile App', 'Landing Page', 'Dashboard UI', 'Marketing Site', 'Identity Refresh', 'API Integration', 'Content Strategy', 'SEO Audit', 'Video Series', 'Packaging Design', 'Product Launch', 'Analytics Dashboard', 'Onboarding Flow']
const TASK_TITLES = ['Define design principles', 'Component library audit', 'Stakeholder interview', 'Wireframe review', 'Prototype iteration', 'API documentation', 'Database migration', 'User testing session', 'SEO keyword research', 'Content draft', 'Client presentation', 'Code review', 'Deploy to staging', 'Accessibility audit', 'Performance optimization', 'Social media assets', 'Email template design', 'Analytics setup', 'Bug fix triage', 'Sprint planning']
const NOTE_TITLES = ['Discovery notes', 'Weekly review', 'Goals', 'Meeting summary', 'Research findings', 'Design decisions', 'Client feedback', 'Architecture notes', 'Content calendar', 'Sprint retrospective', 'Brand guidelines', 'Pricing strategy', 'Process documentation', 'Competitor analysis', 'User personas']
const KB_TITLES = ['Onboarding a new client', 'Writing proposals that close', 'Hourly vs fixed pricing', 'Managing scope creep', 'Brand discovery process', 'Invoicing & payment terms', 'Time blocking for deep work', 'Quarterly business review', 'Client communication tips', 'Project handoff checklist', 'Setting up a design system', 'Handling difficult clients', 'Pricing your services', 'Creating effective proposals', 'Managing multiple projects']
const KB_CATEGORIES = ['Workflow', 'Sales', 'Pricing', 'Process', 'Finance', 'Productivity', 'Planning']
const EXPENSE_VENDORS = ['Figma', 'Adobe', 'Linear', 'Notion', 'Apple', 'Google', 'AWS', 'GitHub', 'Slack', 'Zoom', 'Namecheap', 'Stripe', 'Vercel']
const FILE_NAMES = ['Brief.pdf', 'Wireframes.fig', 'Brand Guidelines.pdf', 'Mockups.png', 'Contract.pdf', 'Invoice.xlsx', 'Research.docx', 'Presentation.key', 'Logo Files.zip', 'Style Guide.pdf', 'Prototype.fig', 'Assets.zip', 'Meeting Notes.docx', 'Analytics.xlsx', 'Video Draft.mp4']
const NOTIF_TITLES = ['Invoice overdue', 'New message received', 'Meeting in 30 minutes', 'Payment received', 'Task due today', 'Lead updated', 'Weekly summary ready', 'Project milestone reached', 'Contract signed', 'Expense reminder']
const GOAL_TITLES = ['Monthly revenue', 'Billable hours', 'Active clients', 'New proposals', 'Take time off', 'Quarterly revenue', 'Yearly growth']

const COLORS = [
  'oklch(0.55 0.12 145)', 'oklch(0.65 0.13 25)', 'oklch(0.55 0.1 230)',
  'oklch(0.6 0.11 70)', 'oklch(0.5 0.08 300)', 'oklch(0.65 0.14 340)',
  'oklch(0.6 0.1 200)', 'oklch(0.55 0.1 150)', 'oklch(0.55 0.15 20)',
  'oklch(0.6 0.08 90)', 'oklch(0.5 0.1 280)', 'oklch(0.6 0.13 160)',
]

function makeInitials(name: string): string {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
}

function randTime(): string {
  const h = randInt(7, 20)
  const m = pick([0, 15, 30, 45])
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

// ---------- User generation ----------
function generateUsers(): User[] {
  return PROFILES.map((p, i) => {
    const now = new Date()
    now.setMonth(now.getMonth() - randInt(2, 8))
    const ts = now.toISOString()
    return {
      id: `usr_${i + 1}`,
      username: p.username,
      fullName: p.fullName,
      email: p.email,
      password: 'demo123',
      avatar: p.avatar,
      role: p.profession,
      bio: p.bio,
      createdAt: ts,
      updatedAt: ts,
    } as User
  })
}

// ---------- Per-user business data generation ----------
function generateUserData(owner: User) {
  const ownerId = owner.id
  const now = new Date().toISOString()

  // Clients (8-20)
  const clientCount = randInt(8, 20)
  const clients: Client[] = []
  for (let i = 0; i < clientCount; i++) {
    const name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`
    const company = `${pick(FIRST_NAMES)}${pick(COMPANY_NAMES)}`
    const color = pick(COLORS)
    const status = pick(['active', 'active', 'active', 'inactive', 'prospect']) as Client['status']
    const totalBilled = status === 'prospect' ? 0 : randInt(2000, 60000)
    const ts = randDate(300)
    clients.push({
      id: `cli_${ownerId}_${i + 1}`,
      ownerId,
      name, company,
      email: `${name.split(' ')[0].toLowerCase()}@${company.toLowerCase()}.com`,
      phone: `+1 ${randInt(200, 999)} ${randInt(100, 999)} ${randInt(1000, 9999)}`,
      avatarColor: color,
      initials: makeInitials(name),
      status,
      totalBilled,
      outstanding: status === 'active' ? randInt(0, 10000) : 0,
      projectsCount: 0,
      location: pick(CITIES),
      tags: pickN(TAGS_POOL, randInt(1, 3)),
      createdAt: ts,
      updatedAt: ts,
    } as Client)
  }

  // Projects (5-15)
  const projectCount = randInt(5, 15)
  const projects: Project[] = []
  for (let i = 0; i < projectCount; i++) {
    const client = clients[randInt(0, clients.length - 1)]
    const name = `${pick(PROJECT_NAMES)}`
    const color = pick(COLORS)
    const status = pick(['planning', 'active', 'active', 'on-hold', 'completed']) as Project['status']
    const progress = status === 'completed' ? 100 : randInt(10, 90)
    const tasksTotal = randInt(10, 50)
    const ts = randDate(200)
    const dueDate = status === 'completed' ? randDate(30) : randFutureDate(90)
    projects.push({
      id: `prj_${ownerId}_${i + 1}`,
      ownerId,
      name,
      clientId: client.id,
      clientName: client.name,
      clientInitials: client.initials,
      clientColor: client.avatarColor,
      status,
      progress,
      budget: randInt(5000, 50000),
      spent: Math.floor(randInt(1000, 40000) * (progress / 100)),
      rate: randInt(60, 150),
      rateType: pick(['hourly', 'fixed']) as Project['rateType'],
      startDate: ts,
      dueDate,
      tasksTotal,
      tasksDone: Math.floor(tasksTotal * (progress / 100)),
      color,
      description: `${name} for ${client.company}.`,
      createdAt: ts,
      updatedAt: ts,
    } as Project)
  }

  // Tasks (30-80)
  const taskCount = randInt(30, 80)
  const tasks: Task[] = []
  for (let i = 0; i < taskCount; i++) {
    const project = projects[randInt(0, projects.length - 1)]
    const status = pick(['backlog', 'todo', 'todo', 'in-progress', 'in-progress', 'review', 'done', 'done']) as Task['status']
    const ts = randDate(60)
    tasks.push({
      id: `tsk_${ownerId}_${i + 1}`,
      ownerId,
      title: pick(TASK_TITLES),
      projectId: project.id,
      projectName: project.name,
      projectColor: project.color,
      status,
      priority: pick(['low', 'medium', 'medium', 'high', 'urgent']) as Task['priority'],
      dueDate: randDate(0) < ts ? randFutureDate(30) : randDate(30),
      estimate: randInt(1, 8),
      assignee: owner.fullName,
      tags: pickN(TAGS_POOL, randInt(0, 2)),
      createdAt: ts,
      updatedAt: ts,
    } as Task)
  }

  // Time entries (20-100)
  const teCount = randInt(20, 100)
  const timeEntries: TimeEntry[] = []
  for (let i = 0; i < teCount; i++) {
    const project = projects[randInt(0, projects.length - 1)]
    const startedAt = new Date()
    startedAt.setDate(startedAt.getDate() - randInt(0, 30))
    startedAt.setHours(randInt(7, 20), randInt(0, 59))
    timeEntries.push({
      id: `te_${ownerId}_${i + 1}`,
      ownerId,
      projectName: project.name,
      projectColor: project.color,
      clientId: project.clientId,
      description: pick(TASK_TITLES).toLowerCase(),
      duration: randInt(1800, 14400),
      startedAt: startedAt.toISOString(),
      billable: rand() > 0.15,
      createdAt: startedAt.toISOString(),
      updatedAt: startedAt.toISOString(),
    } as TimeEntry)
  }

  // Invoices (10-40)
  const invCount = randInt(10, 40)
  const invoices: Invoice[] = []
  for (let i = 0; i < invCount; i++) {
    const client = clients[randInt(0, clients.length - 1)]
    const amount = randInt(500, 15000)
    const status = pick(['draft', 'sent', 'sent', 'paid', 'paid', 'paid', 'overdue', 'cancelled']) as Invoice['status']
    const issueDate = randDate(120)
    const dueDate = new Date(new Date(issueDate).getTime() + 14 * 86400000).toISOString().split('T')[0]
    invoices.push({
      id: `inv_${ownerId}_${i + 1}`,
      ownerId,
      number: `INV-2025-${String(randInt(1, 999)).padStart(4, '0')}`,
      clientId: client.id,
      clientName: client.name,
      clientInitials: client.initials,
      clientColor: client.avatarColor,
      amount,
      status,
      issueDate,
      dueDate,
      paidDate: status === 'paid' ? randDate(60) : undefined,
      items: [{ description: `${pick(PROJECT_NAMES)} — Milestone`, qty: 1, rate: amount, amount }],
      createdAt: issueDate,
      updatedAt: issueDate,
    } as Invoice)
  }

  // Expenses (10-50)
  const expCount = randInt(10, 50)
  const expenses: Expense[] = []
  for (let i = 0; i < expCount; i++) {
    const date = randDate(90)
    expenses.push({
      id: `exp_${ownerId}_${i + 1}`,
      ownerId,
      description: `${pick(EXPENSE_VENDORS)} subscription`,
      category: pick(['software', 'hardware', 'travel', 'office', 'marketing', 'professional', 'other']) as Expense['category'],
      amount: randInt(10, 500),
      date,
      vendor: pick(EXPENSE_VENDORS),
      deductible: rand() > 0.2,
      reimbursable: rand() > 0.7,
      createdAt: date,
      updatedAt: date,
    } as Expense)
  }

  // Leads (5-25)
  const leadCount = randInt(5, 25)
  const leads: Lead[] = []
  for (let i = 0; i < leadCount; i++) {
    const name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`
    const stage = pick(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']) as Lead['stage']
    const lastContact = randDate(30)
    leads.push({
      id: `lead_${ownerId}_${i + 1}`,
      ownerId,
      name,
      company: `${pick(FIRST_NAMES)}${pick(COMPANY_NAMES)}`,
      email: `${name.split(' ')[0].toLowerCase()}@example.com`,
      stage,
      value: randInt(2000, 30000),
      source: pick(['Referral', 'LinkedIn', 'Website', 'Dribbble', 'Cold outreach']),
      probability: stage === 'won' ? 100 : stage === 'lost' ? 0 : randInt(20, 80),
      lastContact,
      nextStep: pick(['Qualify needs', 'Send proposal', 'Schedule call', 'Follow up', 'Onboard']),
      initials: makeInitials(name),
      color: pick(COLORS),
      createdAt: lastContact,
      updatedAt: lastContact,
    } as Lead)
  }

  // Meetings (10-30)
  const mtgCount = randInt(10, 30)
  const meetings: Meeting[] = []
  for (let i = 0; i < mtgCount; i++) {
    const client = clients[randInt(0, clients.length - 1)]
    const date = rand() > 0.5 ? randFutureDate(30) : randDate(30)
    meetings.push({
      id: `mtg_${ownerId}_${i + 1}`,
      ownerId,
      title: `${pick(['Weekly sync', 'Discovery', 'Review', 'Demo', 'Check-in'])} — ${client.company}`,
      clientId: client.id,
      clientName: client.name,
      clientColor: client.avatarColor,
      date,
      time: randTime(),
      duration: pick([30, 45, 60, 90]),
      type: pick(['discovery', 'check-in', 'review', 'demo', 'standup']) as Meeting['type'],
      location: pick(['video', 'in-person', 'phone']) as Meeting['location'],
      agenda: pickN(['Review progress', 'Discuss next steps', 'Get feedback', 'Plan sprint', 'Share updates'], randInt(1, 3)),
      attendees: [client.name, owner.fullName],
      createdAt: date,
      updatedAt: date,
    } as Meeting)
  }

  // Calendar events (15-50)
  const evtCount = randInt(15, 50)
  const calendarEvents: CalendarEvent[] = []
  for (let i = 0; i < evtCount; i++) {
    const date = rand() > 0.5 ? randFutureDate(30) : randDate(30)
    const type = pick(['meeting', 'deadline', 'focus', 'personal', 'reminder']) as CalendarEvent['type']
    const startTime = randTime()
    const endH = parseInt(startTime.split(':')[0]) + randInt(0, 2)
    const endTime = `${String(endH).padStart(2, '0')}:${pick([0, 15, 30, 45]).toString().padStart(2, '0')}`
    calendarEvents.push({
      id: `evt_${ownerId}_${i + 1}`,
      ownerId,
      title: pick([pick(TASK_TITLES), pick(PROJECT_NAMES), 'Gym', 'Lunch', 'Team standup', 'Focus block']),
      date,
      startTime,
      endTime,
      type,
      color: pick(COLORS),
      createdAt: date,
      updatedAt: date,
    } as CalendarEvent)
  }

  // Notes (20-60)
  const noteCount = randInt(20, 60)
  const notes: Note[] = []
  for (let i = 0; i < noteCount; i++) {
    const ts = randDate(60)
    notes.push({
      id: `note_${ownerId}_${i + 1}`,
      ownerId,
      title: pick(NOTE_TITLES),
      content: `# ${pick(NOTE_TITLES)}\n\nKey points:\n- ${pick(TASK_TITLES)}\n- ${pick(TASK_TITLES)}\n- ${pick(TASK_TITLES)}\n\nNext steps:\n1. Follow up with client\n2. Schedule review\n3. Update documentation`,
      tags: pickN(TAGS_POOL, randInt(1, 3)),
      color: pick(COLORS),
      pinned: rand() > 0.7,
      createdAt: ts,
      updatedAt: ts,
    } as Note)
  }

  // KB articles (10-40)
  const kbCount = randInt(10, 40)
  const kbArticles: KbArticle[] = []
  for (let i = 0; i < kbCount; i++) {
    const ts = randDate(90)
    kbArticles.push({
      id: `kb_${ownerId}_${i + 1}`,
      ownerId,
      title: pick(KB_TITLES),
      category: pick(KB_CATEGORIES),
      excerpt: 'A proven framework for getting this right every time.',
      content: 'This is the foundational document. The goal is to give you a repeatable, opinionated framework.',
      icon: 'FileText',
      readTime: randInt(3, 10),
      createdAt: ts,
      updatedAt: ts,
    } as KbArticle)
  }

  // Goals (5-15)
  const goalCount = randInt(5, 15)
  const goals: Goal[] = []
  for (let i = 0; i < goalCount; i++) {
    const type = pick(['revenue', 'hours', 'clients', 'projects', 'personal']) as Goal['type']
    const target = type === 'revenue' ? randInt(10000, 50000) : type === 'hours' ? randInt(80, 200) : randInt(3, 20)
    const ts = randDate(60)
    goals.push({
      id: `goal_${ownerId}_${i + 1}`,
      ownerId,
      title: pick(GOAL_TITLES),
      type,
      target,
      current: Math.floor(target * (rand() * 0.8)),
      unit: type === 'revenue' ? '$' : type === 'hours' ? 'h' : type === 'personal' ? 'd' : '',
      period: pick(['monthly', 'quarterly', 'yearly']) as Goal['period'],
      deadline: randFutureDate(90),
      color: pick(COLORS),
      createdAt: ts,
      updatedAt: ts,
    } as Goal)
  }

  // Notifications (20-80)
  const notifCount = randInt(20, 80)
  const notifications: NotificationItem[] = []
  for (let i = 0; i < notifCount; i++) {
    notifications.push({
      id: `ntf_${ownerId}_${i + 1}`,
      ownerId,
      type: pick(['invoice', 'message', 'task', 'meeting', 'payment', 'system', 'lead']) as NotificationItem['type'],
      title: pick(NOTIF_TITLES),
      description: `${pick(clients).company} — ${pick(TASK_TITLES)}`,
      time: `${randInt(1, 59)}m`,
      read: rand() > 0.3,
      action: pick(['Send reminder', 'View', 'Follow up', 'Mark as paid']),
      createdAt: now,
      updatedAt: now,
    } as NotificationItem)
  }

  // Files (15-50)
  const fileCount = randInt(15, 50)
  const files: FileItem[] = []
  for (let i = 0; i < fileCount; i++) {
    const ts = randDate(60)
    files.push({
      id: `file_${ownerId}_${i + 1}`,
      ownerId,
      name: `${pick(PROJECT_NAMES)} — ${pick(FILE_NAMES)}`,
      type: pick(['image', 'document', 'pdf', 'spreadsheet', 'design', 'archive', 'video', 'audio']) as FileItem['type'],
      size: `${randInt(1, 500)}.${randInt(1, 9)} MB`,
      modified: ts,
      starred: rand() > 0.7,
      createdAt: ts,
      updatedAt: ts,
    } as FileItem)
  }

  // Payments (5-25)
  const payCount = randInt(5, 25)
  const payments: Payment[] = []
  for (let i = 0; i < payCount; i++) {
    const client = clients[randInt(0, clients.length - 1)]
    const date = randDate(90)
    payments.push({
      id: `pay_${ownerId}_${i + 1}`,
      ownerId,
      invoiceNumber: `INV-2025-${String(randInt(1, 999)).padStart(4, '0')}`,
      clientName: client.name,
      clientColor: client.avatarColor,
      amount: randInt(500, 15000),
      method: pick(['bank', 'card', 'paypal', 'stripe', 'wise']) as Payment['method'],
      date,
      status: pick(['completed', 'completed', 'completed', 'pending', 'failed']) as Payment['status'],
      fee: randInt(0, 200),
      createdAt: date,
      updatedAt: date,
    } as Payment)
  }

  // Contracts (5-20)
  const ctCount = randInt(5, 20)
  const contracts: Contract[] = []
  for (let i = 0; i < ctCount; i++) {
    const client = clients[randInt(0, clients.length - 1)]
    const startDate = randDate(180)
    const endDate = new Date(new Date(startDate).getTime() + randInt(30, 365) * 86400000).toISOString().split('T')[0]
    contracts.push({
      id: `ct_${ownerId}_${i + 1}`,
      ownerId,
      title: `${client.company} — ${pick(['Retainer', 'Project', 'NDA', 'MSA'])}`,
      clientId: client.id,
      clientName: client.name,
      clientColor: client.avatarColor,
      type: pick(['retainer', 'fixed', 'hourly', 'nda', 'msa']) as Contract['type'],
      status: pick(['draft', 'sent', 'signed', 'active', 'active', 'expired']) as Contract['status'],
      value: randInt(5000, 50000),
      startDate,
      endDate,
      signedDate: rand() > 0.3 ? randDate(170) : undefined,
      createdAt: startDate,
      updatedAt: startDate,
    } as Contract)
  }

  return { clients, projects, tasks, timeEntries, invoices, expenses, leads, meetings, calendarEvents, notes, kbArticles, goals, notifications, files, payments, contracts }
}

// ---------- Conversation + message generation ----------
const MSG_TEMPLATES = [
  'Hey! How\'s the project going?',
  'Just sent over the latest designs, let me know what you think!',
  'Can we schedule a call for this week?',
  'Thanks for the quick turnaround on that.',
  'I just uploaded the new files to the shared folder.',
  'Did you get a chance to review the proposal?',
  'The client loved the latest mockups!',
  'Let\'s catch up next week to discuss the next phase.',
  'I\'m available for a new project starting next month.',
  'Just invoiced for the milestone — should arrive in your inbox.',
  'Great work on the presentation today!',
  'Can you send me the brand guidelines when you get a chance?',
  'I was referred to you by a colleague — are you taking on new clients?',
  'What\'s your availability like for a quick discovery call?',
  'The payment just went through, thank you!',
  'I had a few questions about the contract terms.',
  'Looking forward to seeing the wireframes!',
  'Let me know if you need any revisions.',
  'Just wrapped up the code review — looks solid!',
  'The analytics dashboard is live. Check it out!',
]

function generateConversationsAndMessages(users: User[]): { conversations: Conversation[]; directMessages: DirectMessage[] } {
  const conversations: Conversation[] = []
  const directMessages: DirectMessage[] = []

  // Each user gets 3-8 conversations with other users.
  //
  // Conversations are SHARED: there is exactly one row per
  // participant-pair with a deterministic id (`conv_<a>_<b>` sorted),
  // and BOTH participants see the same row. We do NOT stamp an
  // ownerId on conversations or messages — `senderId` on the message
  // and `participantIds` on the conversation are all we need.
  //
  // `unreadCounts` is a per-participant map so each user sees their
  // own unread count: the receiver of the last message has a positive
  // count, the sender has 0.
  for (const user of users) {
    const otherUsers = users.filter((u) => u.id !== user.id)
    const convCount = randInt(3, 8)
    const partners = pickN(otherUsers, convCount)

    for (const partner of partners) {
      // Check if conversation already exists (by sorted participant pair)
      const convId = `conv_${[user.id, partner.id].sort().join('_')}`
      if (conversations.some((c) => c.id === convId)) continue

      const msgCount = randInt(3, 15)
      const msgs: DirectMessage[] = []
      let lastMsg = ''
      let lastTime = new Date()

      for (let j = 0; j < msgCount; j++) {
        const sender = j % 2 === 0 ? user : partner
        const text = pick(MSG_TEMPLATES)
        const time = new Date(lastTime.getTime() - randInt(60, 1440) * 60000)
        lastTime = time
        lastMsg = text
        msgs.push({
          id: `dm_${convId}_${j + 1}`,
          // SHARED message — no ownerId. Both participants read it.
          conversationId: convId,
          senderId: sender.id,
          senderName: sender.fullName,
          text,
          read: j < msgCount - 2, // last 2 messages are unread
          createdAt: time.toISOString(),
          updatedAt: time.toISOString(),
        } as DirectMessage)
      }

      directMessages.push(...msgs)

      // Per-participant unread counts. The receiver of the most recent
      // message is the one with unread messages; the sender has 0.
      const lastSender = msgCount > 0 ? (msgCount % 2 === 0 ? partner : user) : user
      const unreadForUser = msgs.filter((m) => !m.read && m.senderId !== user.id).length
      const unreadForPartner = msgs.filter((m) => !m.read && m.senderId !== partner.id).length

      conversations.push({
        id: convId,
        // SHARED conversation — no ownerId. Both participants read it.
        participantIds: [user.id, partner.id],
        participantNames: [user.fullName, partner.fullName],
        participantAvatars: [user.avatar, partner.avatar],
        lastMessage: lastMsg,
        lastMessageTime: lastTime.toISOString(),
        unreadCounts: {
          [user.id]: lastSender.id === user.id ? 0 : unreadForUser,
          [partner.id]: lastSender.id === partner.id ? 0 : unreadForPartner,
        },
        createdAt: msgs[0]?.createdAt || new Date().toISOString(),
        updatedAt: lastTime.toISOString(),
      } as Conversation)
    }
  }

  return { conversations, directMessages }
}

// ---------- Main export ----------
export interface GeneratedData {
  users: User[]
  clients: NewEntity<Client>[]
  projects: NewEntity<Project>[]
  tasks: NewEntity<Task>[]
  timeEntries: NewEntity<TimeEntry>[]
  invoices: NewEntity<Invoice>[]
  expenses: NewEntity<Expense>[]
  leads: NewEntity<Lead>[]
  meetings: NewEntity<Meeting>[]
  calendarEvents: NewEntity<CalendarEvent>[]
  notes: NewEntity<Note>[]
  kbArticles: NewEntity<KbArticle>[]
  goals: NewEntity<Goal>[]
  notifications: NewEntity<NotificationItem>[]
  files: NewEntity<FileItem>[]
  payments: NewEntity<Payment>[]
  contracts: NewEntity<Contract>[]
  conversations: NewEntity<Conversation>[]
  directMessages: NewEntity<DirectMessage>[]
}

/** Generate all seed data for all 12 users. Deterministic — same every time. */
export function generateAllSeedData(): GeneratedData {
  _seed = 42 // reset seed for determinism

  const users = generateUsers()

  const allClients: NewEntity<Client>[] = []
  const allProjects: NewEntity<Project>[] = []
  const allTasks: NewEntity<Task>[] = []
  const allTimeEntries: NewEntity<TimeEntry>[] = []
  const allInvoices: NewEntity<Invoice>[] = []
  const allExpenses: NewEntity<Expense>[] = []
  const allLeads: NewEntity<Lead>[] = []
  const allMeetings: NewEntity<Meeting>[] = []
  const allCalendarEvents: NewEntity<CalendarEvent>[] = []
  const allNotes: NewEntity<Note>[] = []
  const allKbArticles: NewEntity<KbArticle>[] = []
  const allGoals: NewEntity<Goal>[] = []
  const allNotifications: NewEntity<NotificationItem>[] = []
  const allFiles: NewEntity<FileItem>[] = []
  const allPayments: NewEntity<Payment>[] = []
  const allContracts: NewEntity<Contract>[] = []

  for (const user of users) {
    const data = generateUserData(user)
    // Strip id/createdAt/updatedAt since createMany will stamp them
    allClients.push(...data.clients)
    allProjects.push(...data.projects)
    allTasks.push(...data.tasks)
    allTimeEntries.push(...data.timeEntries)
    allInvoices.push(...data.invoices)
    allExpenses.push(...data.expenses)
    allLeads.push(...data.leads)
    allMeetings.push(...data.meetings)
    allCalendarEvents.push(...data.calendarEvents)
    allNotes.push(...data.notes)
    allKbArticles.push(...data.kbArticles)
    allGoals.push(...data.goals)
    allNotifications.push(...data.notifications)
    allFiles.push(...data.files)
    allPayments.push(...data.payments)
    allContracts.push(...data.contracts)
  }

  const { conversations, directMessages } = generateConversationsAndMessages(users)

  return {
    users,
    clients: allClients,
    projects: allProjects,
    tasks: allTasks,
    timeEntries: allTimeEntries,
    invoices: allInvoices,
    expenses: allExpenses,
    leads: allLeads,
    meetings: allMeetings,
    calendarEvents: allCalendarEvents,
    notes: allNotes,
    kbArticles: allKbArticles,
    goals: allGoals,
    notifications: allNotifications,
    files: allFiles,
    payments: allPayments,
    contracts: allContracts,
    conversations,
    directMessages,
  }
}
