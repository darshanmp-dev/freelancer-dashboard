import type {
  Client, Project, Task, TimeEntry, Invoice, Expense, Lead,
  Meeting, CalendarEvent, Message, Note, KbArticle, Goal,
  Notification, FileItem, Payment, Contract
} from './types'

export const currentUser = {
  name: 'Mira Shah',
  initials: 'MS',
  email: 'mira@studiomira.co',
  role: 'Brand & Web Designer',
  color: 'oklch(0.45 0.05 145)',
  plan: 'Pro',
  rate: 95,
  currency: 'USD',
  timezone: 'GMT+5:30',
}

export const clients: Client[] = [
  { id: 'c1', name: 'Daniel Reyes', company: 'Northwind Studio', email: 'daniel@northwind.co', phone: '+1 415 555 0182', avatarColor: 'oklch(0.55 0.12 145)', initials: 'DR', status: 'active', totalBilled: 42800, outstanding: 4200, projectsCount: 3, location: 'San Francisco, US', tags: ['design', 'retainer'], createdAt: '2024-08-12', note: 'Long-term retainer. Prefers async updates.' },
  { id: 'c2', name: 'Aiko Tanaka', company: 'Hanami Tea Co.', email: 'aiko@hanamitea.jp', avatarColor: 'oklch(0.65 0.13 25)', initials: 'AT', status: 'active', totalBilled: 18650, outstanding: 0, projectsCount: 2, location: 'Kyoto, JP', tags: ['branding', 'packaging'], createdAt: '2024-11-03', note: 'Brand refresh + packaging system.' },
  { id: 'c3', name: 'Lucas Moreau', company: 'Atelier Lumière', email: 'lucas@atelierlumiere.fr', avatarColor: 'oklch(0.55 0.1 230)', initials: 'LM', status: 'active', totalBilled: 31200, outstanding: 7800, projectsCount: 4, location: 'Paris, FR', tags: ['web', 'design'], createdAt: '2024-05-22', note: 'Web design + ongoing maintenance.' },
  { id: 'c4', name: 'Priya Nair', company: 'Saffron Health', email: 'priya@saffronhealth.in', avatarColor: 'oklch(0.6 0.11 70)', initials: 'PN', status: 'active', totalBilled: 24600, outstanding: 0, projectsCount: 2, location: 'Bangalore, IN', tags: ['healthcare', 'app'], createdAt: '2025-01-14', note: 'Telemedicine app UI design.' },
  { id: 'c5', name: 'Marcus Holloway', company: 'Holloway & Sons', email: 'marcus@hollowaysons.com', avatarColor: 'oklch(0.5 0.08 300)', initials: 'MH', status: 'prospect', totalBilled: 0, outstanding: 0, projectsCount: 0, location: 'London, UK', tags: ['consulting'], createdAt: '2025-06-02', note: 'Initial discovery call scheduled.' },
  { id: 'c6', name: 'Sofia Castellano', company: 'Olive & Vine', email: 'sofia@oliveandvine.it', avatarColor: 'oklch(0.55 0.1 150)', initials: 'SC', status: 'active', totalBilled: 9800, outstanding: 2400, projectsCount: 1, location: 'Florence, IT', tags: ['restaurant', 'branding'], createdAt: '2025-03-19', note: 'Restaurant brand identity.' },
  { id: 'c7', name: 'Erik Lindqvist', company: 'Fjord Labs', email: 'erik@fjordlabs.no', avatarColor: 'oklch(0.6 0.1 200)', initials: 'EL', status: 'inactive', totalBilled: 15400, outstanding: 0, projectsCount: 1, location: 'Oslo, NO', tags: ['saas', 'web'], createdAt: '2024-09-08', note: 'Project completed in Q1.' },
  { id: 'c8', name: 'Amara Okafor', company: 'Bloom Academy', email: 'amara@bloomacademy.com', avatarColor: 'oklch(0.65 0.14 340)', initials: 'AO', status: 'active', totalBilled: 12750, outstanding: 0, projectsCount: 1, location: 'Lagos, NG', tags: ['education', 'design'], createdAt: '2025-04-11', note: 'Learning platform redesign.' },
]

export const projects: Project[] = [
  { id: 'p1', name: 'Northwind Brand System', clientId: 'c1', clientName: 'Northwind Studio', clientInitials: 'DR', clientColor: 'oklch(0.55 0.12 145)', status: 'active', progress: 68, budget: 24000, spent: 16320, rate: 95, rateType: 'hourly', startDate: '2025-04-01', dueDate: '2025-08-15', tasksTotal: 42, tasksDone: 28, color: 'oklch(0.55 0.12 145)', description: 'Comprehensive brand system covering identity, typography, motion principles, and a component library for digital products.' },
  { id: 'p2', name: 'Hanami Packaging Refresh', clientId: 'c2', clientName: 'Hanami Tea Co.', clientInitials: 'AT', clientColor: 'oklch(0.65 0.13 25)', status: 'active', progress: 82, budget: 12000, spent: 9840, rate: 110, rateType: 'fixed', startDate: '2025-05-10', dueDate: '2025-07-05', tasksTotal: 24, tasksDone: 20, color: 'oklch(0.65 0.13 25)', description: 'Refreshed packaging system across 18 SKUs with new illustration direction and sustainable materials.' },
  { id: 'p3', name: 'Atelier Lumière Website', clientId: 'c3', clientName: 'Atelier Lumière', clientInitials: 'LM', clientColor: 'oklch(0.55 0.1 230)', status: 'active', progress: 45, budget: 18000, spent: 8100, rate: 95, rateType: 'fixed', startDate: '2025-06-01', dueDate: '2025-09-30', tasksTotal: 36, tasksDone: 16, color: 'oklch(0.55 0.1 230)', description: 'Editorial portfolio website with case study system, CMS, and subtle motion design.' },
  { id: 'p4', name: 'Saffron Telemedicine UI', clientId: 'c4', clientName: 'Saffron Health', clientInitials: 'PN', clientColor: 'oklch(0.6 0.11 70)', status: 'active', progress: 91, budget: 15000, spent: 13650, rate: 100, rateType: 'fixed', startDate: '2025-02-15', dueDate: '2025-06-30', tasksTotal: 28, tasksDone: 25, color: 'oklch(0.6 0.11 70)', description: 'Patient-facing telemedicine interface for booking, video consultations, and prescriptions.' },
  { id: 'p5', name: 'Olive & Vine Identity', clientId: 'c6', clientName: 'Olive & Vine', clientInitials: 'SC', clientColor: 'oklch(0.55 0.1 150)', status: 'planning', progress: 12, budget: 9800, spent: 1176, rate: 90, rateType: 'fixed', startDate: '2025-06-20', dueDate: '2025-09-10', tasksTotal: 18, tasksDone: 2, color: 'oklch(0.55 0.1 150)', description: 'Identity system for a Tuscan restaurant — wordmark, menu system, signage, and digital touchpoints.' },
  { id: 'p6', name: 'Bloom Academy Redesign', clientId: 'c8', clientName: 'Bloom Academy', clientInitials: 'AO', clientColor: 'oklch(0.65 0.14 340)', status: 'on-hold', progress: 38, budget: 12750, spent: 4845, rate: 85, rateType: 'hourly', startDate: '2025-04-15', dueDate: '2025-08-20', tasksTotal: 32, tasksDone: 12, color: 'oklch(0.65 0.14 340)', description: 'Complete learning platform redesign with new course catalog, progress tracking, and community features.' },
  { id: 'p7', name: 'Fjord Labs Marketing Site', clientId: 'c7', clientName: 'Fjord Labs', clientInitials: 'EL', clientColor: 'oklch(0.6 0.1 200)', status: 'completed', progress: 100, budget: 15400, spent: 15400, rate: 95, rateType: 'fixed', startDate: '2024-09-15', dueDate: '2024-12-20', tasksTotal: 22, tasksDone: 22, color: 'oklch(0.6 0.1 200)', description: 'Marketing site for a climate-tech startup, including interactive data visualizations.' },
]

export const tasks: Task[] = [
  { id: 't1', title: 'Define motion principles for brand', projectId: 'p1', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', status: 'in-progress', priority: 'high', dueDate: '2025-06-30', estimate: 4, assignee: 'MS', tags: ['brand', 'motion'] },
  { id: 't2', title: 'Component library audit', projectId: 'p1', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', status: 'todo', priority: 'medium', dueDate: '2025-07-02', estimate: 6, assignee: 'MS', tags: ['design-system'] },
  { id: 't3', title: 'Stakeholder interview synthesis', projectId: 'p1', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', status: 'done', priority: 'high', dueDate: '2025-06-15', estimate: 3, assignee: 'MS', tags: ['research'] },
  { id: 't4', title: 'Finalize tea tin dieline', projectId: 'p2', projectName: 'Hanami Packaging Refresh', projectColor: 'oklch(0.65 0.13 25)', status: 'review', priority: 'urgent', dueDate: '2025-06-28', estimate: 2, assignee: 'MS', tags: ['packaging'] },
  { id: 't5', title: 'Photography direction doc', projectId: 'p2', projectName: 'Hanami Packaging Refresh', projectColor: 'oklch(0.65 0.13 25)', status: 'todo', priority: 'low', dueDate: '2025-07-03', estimate: 3, assignee: 'MS', tags: ['photo'] },
  { id: 't6', title: 'Case study layout exploration', projectId: 'p3', projectName: 'Atelier Lumière Website', projectColor: 'oklch(0.55 0.1 230)', status: 'in-progress', priority: 'medium', dueDate: '2025-07-01', estimate: 5, assignee: 'MS', tags: ['web'] },
  { id: 't7', title: 'CMS schema definition', projectId: 'p3', projectName: 'Atelier Lumière Website', projectColor: 'oklch(0.55 0.1 230)', status: 'todo', priority: 'high', dueDate: '2025-07-05', estimate: 4, assignee: 'MS', tags: ['cms', 'web'] },
  { id: 't8', title: 'Patient onboarding flow', projectId: 'p4', projectName: 'Saffron Telemedicine UI', projectColor: 'oklch(0.6 0.11 70)', status: 'done', priority: 'urgent', dueDate: '2025-06-20', estimate: 6, assignee: 'MS', tags: ['ux'] },
  { id: 't9', title: 'Accessibility audit pass', projectId: 'p4', projectName: 'Saffron Telemedicine UI', projectColor: 'oklch(0.6 0.11 70)', status: 'in-progress', priority: 'high', dueDate: '2025-06-29', estimate: 4, assignee: 'MS', tags: ['a11y'] },
  { id: 't10', title: 'Wordmark concept sketches', projectId: 'p5', projectName: 'Olive & Vine Identity', projectColor: 'oklch(0.55 0.1 150)', status: 'in-progress', priority: 'medium', dueDate: '2025-07-04', estimate: 5, assignee: 'MS', tags: ['brand'] },
  { id: 't11', title: 'Competitor analysis', projectId: 'p5', projectName: 'Olive & Vine Identity', projectColor: 'oklch(0.55 0.1 150)', status: 'done', priority: 'low', dueDate: '2025-06-22', estimate: 2, assignee: 'MS', tags: ['research'] },
  { id: 't12', title: 'Update invoices for June', projectId: 'p1', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', status: 'backlog', priority: 'low', dueDate: '2025-07-10', estimate: 1, assignee: 'MS', tags: ['admin'] },
  { id: 't13', title: 'Schedule weekly sync with Daniel', projectId: 'p1', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', status: 'todo', priority: 'medium', dueDate: '2025-06-30', estimate: 0.5, assignee: 'MS', tags: ['meeting'] },
  { id: 't14', title: 'Send proposal to Holloway', projectId: 'p1', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', status: 'todo', priority: 'urgent', dueDate: '2025-06-27', estimate: 2, assignee: 'MS', tags: ['proposal'] },
]

export const timeEntries: TimeEntry[] = [
  { id: 'te1', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', clientId: 'c1', description: 'Motion principles draft', duration: 5400, startedAt: '2025-06-27T09:30:00', billable: true },
  { id: 'te2', projectName: 'Hanami Packaging Refresh', projectColor: 'oklch(0.65 0.13 25)', clientId: 'c2', description: 'Dieline refinement', duration: 7200, startedAt: '2025-06-27T11:30:00', billable: true },
  { id: 'te3', projectName: 'Atelier Lumière Website', projectColor: 'oklch(0.55 0.1 230)', clientId: 'c3', description: 'Case study layout', duration: 9000, startedAt: '2025-06-26T14:00:00', billable: true },
  { id: 'te4', projectName: 'Saffron Telemedicine UI', projectColor: 'oklch(0.6 0.11 70)', clientId: 'c4', description: 'A11y audit', duration: 6300, startedAt: '2025-06-26T10:00:00', billable: true },
  { id: 'te5', projectName: 'Olive & Vine Identity', projectColor: 'oklch(0.55 0.1 150)', clientId: 'c6', description: 'Wordmark sketches', duration: 4500, startedAt: '2025-06-25T16:00:00', billable: true },
  { id: 'te6', projectName: 'Northwind Brand System', projectColor: 'oklch(0.55 0.12 145)', clientId: 'c1', description: 'Stakeholder interview', duration: 10800, startedAt: '2025-06-25T09:00:00', billable: true },
  { id: 'te7', projectName: 'Admin', projectColor: 'oklch(0.5 0.005 90)', clientId: '', description: 'Email & planning', duration: 3600, startedAt: '2025-06-24T08:00:00', billable: false },
  { id: 'te8', projectName: 'Hanami Packaging Refresh', projectColor: 'oklch(0.65 0.13 25)', clientId: 'c2', description: 'Photo direction', duration: 5400, startedAt: '2025-06-24T13:00:00', billable: true },
]

export const invoices: Invoice[] = [
  { id: 'i1', number: 'INV-2025-024', clientId: 'c1', clientName: 'Northwind Studio', clientInitials: 'DR', clientColor: 'oklch(0.55 0.12 145)', amount: 4200, status: 'sent', issueDate: '2025-06-15', dueDate: '2025-06-29', items: [{ description: 'Brand system retainer — June', qty: 1, rate: 4200, amount: 4200 }] },
  { id: 'i2', number: 'INV-2025-023', clientId: 'c3', clientName: 'Atelier Lumière', clientInitials: 'LM', clientColor: 'oklch(0.55 0.1 230)', amount: 7800, status: 'overdue', issueDate: '2025-05-20', dueDate: '2025-06-03', items: [{ description: 'Website design — Phase 1', qty: 1, rate: 7800, amount: 7800 }] },
  { id: 'i3', number: 'INV-2025-022', clientId: 'c4', clientName: 'Saffron Health', clientInitials: 'PN', clientColor: 'oklch(0.6 0.11 70)', amount: 6800, status: 'paid', issueDate: '2025-05-15', dueDate: '2025-05-29', paidDate: '2025-05-26', items: [{ description: 'Telemedicine UI — Milestone 3', qty: 1, rate: 6800, amount: 6800 }] },
  { id: 'i4', number: 'INV-2025-021', clientId: 'c2', clientName: 'Hanami Tea Co.', clientInitials: 'AT', clientColor: 'oklch(0.65 0.13 25)', amount: 5400, status: 'paid', issueDate: '2025-05-10', dueDate: '2025-05-24', paidDate: '2025-05-22', items: [{ description: 'Packaging refresh — Milestone 2', qty: 1, rate: 5400, amount: 5400 }] },
  { id: 'i5', number: 'INV-2025-025', clientId: 'c6', clientName: 'Olive & Vine', clientInitials: 'SC', clientColor: 'oklch(0.55 0.1 150)', amount: 2400, status: 'draft', issueDate: '2025-06-25', dueDate: '2025-07-09', items: [{ description: 'Identity — Deposit', qty: 1, rate: 2400, amount: 2400 }] },
  { id: 'i6', number: 'INV-2025-020', clientId: 'c1', clientName: 'Northwind Studio', clientInitials: 'DR', clientColor: 'oklch(0.55 0.12 145)', amount: 4200, status: 'paid', issueDate: '2025-05-15', dueDate: '2025-05-29', paidDate: '2025-05-27', items: [{ description: 'Brand system retainer — May', qty: 1, rate: 4200, amount: 4200 }] },
  { id: 'i7', number: 'INV-2025-019', clientId: 'c3', clientName: 'Atelier Lumière', clientInitials: 'LM', clientColor: 'oklch(0.55 0.1 230)', amount: 3900, status: 'paid', issueDate: '2025-04-20', dueDate: '2025-05-04', paidDate: '2025-05-02', items: [{ description: 'Website design — Discovery', qty: 1, rate: 3900, amount: 3900 }] },
  { id: 'i8', number: 'INV-2025-018', clientId: 'c8', clientName: 'Bloom Academy', clientInitials: 'AO', clientColor: 'oklch(0.65 0.14 340)', amount: 4500, status: 'paid', issueDate: '2025-04-15', dueDate: '2025-04-29', paidDate: '2025-04-28', items: [{ description: 'Redesign — Milestone 1', qty: 1, rate: 4500, amount: 4500 }] },
]

export const expenses: Expense[] = [
  { id: 'e1', description: 'Figma Organization plan', category: 'software', amount: 75, date: '2025-06-01', vendor: 'Figma', deductible: true, reimbursable: false },
  { id: 'e2', description: 'Adobe Creative Cloud', category: 'software', amount: 59.99, date: '2025-06-01', vendor: 'Adobe', deductible: true, reimbursable: false },
  { id: 'e3', description: 'Linear Standard', category: 'software', amount: 32, date: '2025-06-01', vendor: 'Linear', deductible: true, reimbursable: false },
  { id: 'e4', description: 'Coffee meeting with Marcus', category: 'travel', amount: 18.50, date: '2025-06-20', vendor: 'Blue Bottle', deductible: false, reimbursable: true },
  { id: 'e5', description: 'External monitor', category: 'hardware', amount: 420, date: '2025-06-12', vendor: 'Apple', deductible: true, reimbursable: false },
  { id: 'e6', description: 'Notion Plus', category: 'software', amount: 12, date: '2025-06-01', vendor: 'Notion', deductible: true, reimbursable: false },
  { id: 'e7', description: 'Accountant consultation', category: 'professional', amount: 240, date: '2025-06-10', vendor: 'Ledger Co.', deductible: true, reimbursable: false },
  { id: 'e8', description: 'Domain renewal', category: 'software', amount: 14.99, date: '2025-06-05', vendor: 'Porkbun', deductible: true, reimbursable: false },
]

export const leads: Lead[] = [
  { id: 'l1', name: 'Marcus Holloway', company: 'Holloway & Sons', email: 'marcus@hollowaysons.com', stage: 'proposal', value: 18000, source: 'Referral from Daniel', probability: 60, lastContact: '2025-06-22', nextStep: 'Send proposal', initials: 'MH', color: 'oklch(0.5 0.08 300)' },
  { id: 'l2', name: 'Yuki Watanabe', company: 'Kinto Labs', email: 'yuki@kintolabs.jp', stage: 'qualified', value: 12000, source: 'LinkedIn', probability: 40, lastContact: '2025-06-19', nextStep: 'Schedule discovery call', initials: 'YW', color: 'oklch(0.6 0.1 200)' },
  { id: 'l3', name: 'Helena Vos', company: 'Studio Vos', email: 'helena@studiovos.nl', stage: 'negotiation', value: 24000, source: 'Dribbble', probability: 75, lastContact: '2025-06-24', nextStep: 'Finalize scope', initials: 'HV', color: 'oklch(0.65 0.13 25)' },
  { id: 'l4', name: 'Raj Patel', company: 'Aperture Goods', email: 'raj@aperturegoods.com', stage: 'new', value: 8500, source: 'Website', probability: 20, lastContact: '2025-06-25', nextStep: 'Qualify needs', initials: 'RP', color: 'oklch(0.55 0.1 230)' },
  { id: 'l5', name: 'Ingrid Karlsson', company: 'Northwave Co.', email: 'ingrid@northwave.se', stage: 'won', value: 15000, source: 'Referral', probability: 100, lastContact: '2025-06-15', nextStep: 'Onboard client', initials: 'IK', color: 'oklch(0.55 0.12 145)' },
  { id: 'l6', name: 'Tom Becker', company: 'Becker Bau', email: 'tom@beckerbau.de', stage: 'lost', value: 9000, source: 'Cold outreach', probability: 0, lastContact: '2025-05-30', nextStep: 'Closed-lost', initials: 'TB', color: 'oklch(0.5 0.005 90)' },
]

export const meetings: Meeting[] = [
  { id: 'm1', title: 'Weekly sync — Northwind', clientId: 'c1', clientName: 'Northwind Studio', clientColor: 'oklch(0.55 0.12 145)', date: '2025-06-27', time: '10:00', duration: 30, type: 'check-in', location: 'video', agenda: ['Review motion principles draft', 'Align on Q3 deliverables', 'Discuss team expansion'], attendees: ['Daniel Reyes', 'Mira Shah'] },
  { id: 'm2', title: 'Hanami — Dieline review', clientId: 'c2', clientName: 'Hanami Tea Co.', clientColor: 'oklch(0.65 0.13 25)', date: '2025-06-27', time: '14:00', duration: 45, type: 'review', location: 'video', agenda: ['Walk through dieline revisions', 'Confirm Pantone selections', 'Plan printer site visit'], attendees: ['Aiko Tanaka', 'Mira Shah'] },
  { id: 'm3', title: 'Atelier Lumière — Case study review', clientId: 'c3', clientName: 'Atelier Lumière', clientColor: 'oklch(0.55 0.1 230)', date: '2025-06-28', time: '11:00', duration: 60, type: 'review', location: 'video', agenda: ['Present 3 layout directions', 'Get feedback on typography'], attendees: ['Lucas Moreau', 'Mira Shah'] },
  { id: 'm4', title: 'Saffron — A11y sign-off', clientId: 'c4', clientName: 'Saffron Health', clientColor: 'oklch(0.6 0.11 70)', date: '2025-06-30', time: '09:30', duration: 30, type: 'review', location: 'video', agenda: ['Walk through audit findings', 'Sign off on remediation plan'], attendees: ['Priya Nair', 'Mira Shah'] },
  { id: 'm5', title: 'Holloway — Discovery', clientId: 'c5', clientName: 'Holloway & Sons', clientColor: 'oklch(0.5 0.08 300)', date: '2025-07-01', time: '15:00', duration: 60, type: 'discovery', location: 'video', agenda: ['Understand business goals', 'Scope engagement', 'Discuss timeline'], attendees: ['Marcus Holloway', 'Mira Shah'] },
  { id: 'm6', title: 'Olive & Vine — Concept presentation', clientId: 'c6', clientName: 'Olive & Vine', clientColor: 'oklch(0.55 0.1 150)', date: '2025-07-03', time: '13:00', duration: 45, type: 'demo', location: 'in-person', agenda: ['Present 3 wordmark directions', 'Discuss menu system direction'], attendees: ['Sofia Castellano', 'Mira Shah'] },
]

export const calendarEvents: CalendarEvent[] = [
  { id: 'ev1', title: 'Weekly sync — Northwind', date: '2025-06-27', startTime: '10:00', endTime: '10:30', type: 'meeting', color: 'oklch(0.55 0.12 145)', clientId: 'c1' },
  { id: 'ev2', title: 'Dieline review — Hanami', date: '2025-06-27', startTime: '14:00', endTime: '14:45', type: 'meeting', color: 'oklch(0.65 0.13 25)', clientId: 'c2' },
  { id: 'ev3', title: 'Focus: Motion principles', date: '2025-06-27', startTime: '15:30', endTime: '17:30', type: 'focus', color: 'oklch(0.5 0.005 90)' },
  { id: 'ev4', title: 'Case study review — Atelier', date: '2025-06-28', startTime: '11:00', endTime: '12:00', type: 'meeting', color: 'oklch(0.55 0.1 230)', clientId: 'c3' },
  { id: 'ev5', title: 'Send Holloway proposal', date: '2025-06-27', startTime: '17:30', endTime: '17:30', type: 'deadline', color: 'oklch(0.65 0.13 340)' },
  { id: 'ev6', title: 'Saffron a11y sign-off', date: '2025-06-30', startTime: '09:30', endTime: '10:00', type: 'meeting', color: 'oklch(0.6 0.11 70)', clientId: 'c4' },
  { id: 'ev7', title: 'Northwind invoice due', date: '2025-06-29', startTime: '00:00', endTime: '00:00', type: 'deadline', color: 'oklch(0.58 0.2 25)' },
  { id: 'ev8', title: 'Holloway discovery', date: '2025-07-01', startTime: '15:00', endTime: '16:00', type: 'meeting', color: 'oklch(0.5 0.08 300)' },
  { id: 'ev9', title: 'Olive & Vine concept review', date: '2025-07-03', startTime: '13:00', endTime: '13:45', type: 'meeting', color: 'oklch(0.55 0.1 150)', clientId: 'c6' },
  { id: 'ev10', title: 'Gym', date: '2025-06-27', startTime: '07:00', endTime: '08:00', type: 'personal', color: 'oklch(0.6 0.11 70)' },
]

export const messages: Message[] = [
  { id: 'msg1', clientId: 'c1', clientName: 'Daniel Reyes', clientColor: 'oklch(0.55 0.12 145)', clientInitials: 'DR', preview: 'Looks great — love the easing on the second option', time: '2m', unread: 2, messages: [
    { id: 'm1', from: 'them', text: 'Morning Mira! Got a sec to review the motion principles deck?', time: '9:12 AM' },
    { id: 'm2', from: 'me', text: 'Sure, sending it over now.', time: '9:14 AM' },
    { id: 'm3', from: 'them', text: 'Looks great — love the easing on the second option', time: '9:32 AM' },
    { id: 'm4', from: 'them', text: 'Can we apply the same to the loading states?', time: '9:32 AM' },
  ]},
  { id: 'msg2', clientId: 'c2', clientName: 'Aiko Tanaka', clientColor: 'oklch(0.65 0.13 25)', clientInitials: 'AT', preview: 'The dielines look perfect. Thank you!', time: '1h', unread: 0, messages: [
    { id: 'm1', from: 'me', text: 'Hi Aiko, I\'ve uploaded the revised dielines.', time: '11:00 AM' },
    { id: 'm2', from: 'them', text: 'The dielines look perfect. Thank you!', time: '12:30 PM' },
  ]},
  { id: 'msg3', clientId: 'c3', clientName: 'Lucas Moreau', clientColor: 'oklch(0.55 0.1 230)', clientInitials: 'LM', preview: 'Let\'s push the review to Friday', time: '3h', unread: 1, messages: [
    { id: 'm1', from: 'them', text: 'Let\'s push the review to Friday', time: '8:45 AM' },
  ]},
  { id: 'msg4', clientId: 'c4', clientName: 'Priya Nair', clientColor: 'oklch(0.6 0.11 70)', clientInitials: 'PN', preview: 'Thank you for the a11y work — really thorough', time: '5h', unread: 0, messages: [
    { id: 'm1', from: 'them', text: 'Thank you for the a11y work — really thorough', time: 'Yesterday' },
  ]},
  { id: 'msg5', clientId: 'c6', clientName: 'Sofia Castellano', clientColor: 'oklch(0.55 0.1 150)', clientInitials: 'SC', preview: 'Looking forward to seeing the concepts!', time: '1d', unread: 0, messages: [
    { id: 'm1', from: 'them', text: 'Looking forward to seeing the concepts!', time: 'Yesterday' },
  ]},
  { id: 'msg6', clientId: 'c5', clientName: 'Marcus Holloway', clientColor: 'oklch(0.5 0.08 300)', clientInitials: 'MH', preview: 'Discovery call confirmed for Tuesday', time: '2d', unread: 0, messages: [
    { id: 'm1', from: 'them', text: 'Discovery call confirmed for Tuesday', time: '2 days ago' },
  ]},
]

export const notes: Note[] = [
  { id: 'n1', title: 'Discovery — Holloway & Sons', content: 'Marcus wants a complete rebrand. Budget range $15-20k. Timeline: Q3. Key concerns: legacy equity in current mark, want to keep some continuity.\n\nDecision makers: Marcus (CEO), Sara (CMO).\n\nNext: send proposal by June 27.', tags: ['discovery', 'lead'], color: 'oklch(0.5 0.08 300)', pinned: true, updatedAt: '2025-06-25T14:30:00' },
  { id: 'n2', title: 'Motion principles — Northwind', content: 'Three core principles:\n1. Confident — never hesitant, snappy easings\n2. Purposeful — every motion explains something\n3. Calm — never frantic, respects attention\n\nReference: Linear, Vercel, Stripe dashboards.', tags: ['brand', 'motion'], color: 'oklch(0.55 0.12 145)', pinned: true, updatedAt: '2025-06-27T10:45:00', projectId: 'p1', projectName: 'Northwind Brand System' },
  { id: 'n3', title: 'Packaging — Pantone selections', content: 'Hanami: PMS 7401 (cream), PMS 5625 (deep green), PMS 484 (clay).\n\nPrinter confirmed availability. Press check scheduled for July 8.', tags: ['packaging', 'print'], color: 'oklch(0.65 0.13 25)', pinned: false, updatedAt: '2025-06-24T16:00:00', projectId: 'p2', projectName: 'Hanami Packaging Refresh' },
  { id: 'n4', title: 'Weekly review — W26', content: 'What shipped:\n- Motion principles v1\n- Dieline revisions\n- A11y audit complete\n\nBlockers: Lucas pushed review to Friday.\n\nNext week: finalize Hanami, start Atelier case study layouts.', tags: ['review', 'weekly'], color: 'oklch(0.5 0.005 90)', pinned: false, updatedAt: '2025-06-23T18:00:00' },
  { id: 'n5', title: 'A11y audit findings — Saffron', content: 'Critical:\n- Color contrast on appointment cards (1.4:1)\n- Focus states missing on tab navigation\n\nMedium:\n- Heading hierarchy in patient dashboard\n- Form error announcements\n\nPlan: fix criticals this week, mediums next sprint.', tags: ['a11y', 'ux'], color: 'oklch(0.6 0.11 70)', pinned: false, updatedAt: '2025-06-26T11:00:00', projectId: 'p4', projectName: 'Saffron Telemedicine UI' },
  { id: 'n6', title: 'Goals — Q3', content: 'Q3 goals:\n- Revenue: $45k (need to close Holloway + 1 more retainer)\n- Reduce admin time to <5%\n- Build out component library as productized service\n- Take 2 weeks off in August', tags: ['goals', 'planning'], color: 'oklch(0.55 0.1 150)', pinned: true, updatedAt: '2025-06-20T09:00:00' },
]

export const kbArticles: KbArticle[] = [
  { id: 'k1', title: 'Onboarding a new client', category: 'Workflow', excerpt: 'The repeatable process for kicking off a new engagement, from signed contract to first deliverable.', content: 'A structured onboarding process sets the tone for the entire engagement...', icon: 'UserPlus', updatedAt: '2025-06-12', readTime: 4 },
  { id: 'k2', title: 'Writing proposals that close', category: 'Sales', excerpt: 'A proven proposal structure used to win $400k+ in business last year.', content: 'Proposals should feel inevitable, not persuasive...', icon: 'FileText', updatedAt: '2025-06-08', readTime: 6 },
  { id: 'k3', title: 'Hourly vs fixed pricing', category: 'Pricing', excerpt: 'When to use each model, and how to transition clients between them.', content: 'Pricing is positioning...', icon: 'DollarSign', updatedAt: '2025-05-30', readTime: 5 },
  { id: 'k4', title: 'Managing scope creep', category: 'Workflow', excerpt: 'Tactics for protecting your time and your margins without damaging the client relationship.', content: 'Scope creep is rarely malicious...', icon: 'Shield', updatedAt: '2025-05-22', readTime: 7 },
  { id: 'k5', title: 'Brand discovery process', category: 'Process', excerpt: 'The 5-step discovery framework used on every brand engagement.', content: 'Discovery is where the real work happens...', icon: 'Search', updatedAt: '2025-05-15', readTime: 8 },
  { id: 'k6', title: 'Invoicing & payment terms', category: 'Finance', excerpt: 'Standard terms, late payment scripts, and how to chase without burning bridges.', content: 'Cash flow is oxygen...', icon: 'Receipt', updatedAt: '2025-05-10', readTime: 4 },
  { id: 'k7', title: 'Time blocking for deep work', category: 'Productivity', excerpt: 'A calendar structure that protects 4+ hours of focused work every day.', content: 'Context switching is the enemy of design work...', icon: 'Clock', updatedAt: '2025-05-04', readTime: 5 },
  { id: 'k8', title: 'Quarterly business review', category: 'Planning', excerpt: 'A simple quarterly ritual for reviewing what worked and what to change.', content: 'Freelancers rarely step back to work on the business...', icon: 'TrendingUp', updatedAt: '2025-04-28', readTime: 6 },
]

export const goals: Goal[] = [
  { id: 'g1', title: 'Monthly revenue', type: 'revenue', target: 18000, current: 14200, unit: '$', period: 'monthly', deadline: '2025-06-30', color: 'oklch(0.55 0.12 145)' },
  { id: 'g2', title: 'Billable hours', type: 'hours', target: 120, current: 87, unit: 'h', period: 'monthly', deadline: '2025-06-30', color: 'oklch(0.6 0.11 70)' },
  { id: 'g3', title: 'Active clients', type: 'clients', target: 6, current: 5, unit: '', period: 'monthly', deadline: '2025-06-30', color: 'oklch(0.55 0.1 230)' },
  { id: 'g4', title: 'Quarterly revenue', type: 'revenue', target: 48000, current: 38600, unit: '$', period: 'quarterly', deadline: '2025-09-30', color: 'oklch(0.65 0.13 25)' },
  { id: 'g5', title: 'New proposals sent', type: 'projects', target: 8, current: 5, unit: '', period: 'quarterly', deadline: '2025-09-30', color: 'oklch(0.5 0.08 300)' },
  { id: 'g6', title: 'Take 2 weeks off', type: 'personal', target: 14, current: 0, unit: 'd', period: 'yearly', deadline: '2025-12-31', color: 'oklch(0.65 0.14 340)' },
]

export const notifications: Notification[] = [
  { id: 'nt1', type: 'invoice', title: 'Invoice overdue', description: 'Atelier Lumière — INV-2025-023 ($7,800) is 24 days overdue', time: '10m', read: false, action: 'Send reminder' },
  { id: 'nt2', type: 'message', title: 'New message from Daniel', description: 'Can we apply the same easing to the loading states?', time: '2m', read: false },
  { id: 'nt3', type: 'meeting', title: 'Meeting in 30 minutes', description: 'Hanami — Dieline review at 2:00 PM', time: '30m', read: false },
  { id: 'nt4', type: 'payment', title: 'Payment received', description: 'Saffron Health paid INV-2025-022 ($6,800)', time: '1h', read: true },
  { id: 'nt5', type: 'task', title: 'Task due today', description: 'Send proposal to Holloway — urgent', time: '2h', read: true },
  { id: 'nt6', type: 'lead', title: 'Lead updated', description: 'Helena Vos moved to Negotiation stage', time: '4h', read: true },
  { id: 'nt7', type: 'system', title: 'Weekly summary ready', description: 'You logged 32h and earned $4,200 this week', time: '1d', read: true },
]

export const files: FileItem[] = [
  { id: 'f1', name: 'Northwind — Motion Principles v3.fig', type: 'design', size: '24.8 MB', modified: '2025-06-27', clientId: 'c1', projectName: 'Northwind Brand System', starred: true },
  { id: 'f2', name: 'Hanami — Dielines Final.pdf', type: 'pdf', size: '8.2 MB', modified: '2025-06-27', clientId: 'c2', projectName: 'Hanami Packaging Refresh', starred: true },
  { id: 'f3', name: 'Saffron — A11y Audit.pdf', type: 'pdf', size: '3.4 MB', modified: '2025-06-26', clientId: 'c4', projectName: 'Saffron Telemedicine UI', starred: false },
  { id: 'f4', name: 'Atelier — Case Study Layouts.png', type: 'image', size: '12.1 MB', modified: '2025-06-26', clientId: 'c3', projectName: 'Atelier Lumière Website', starred: false },
  { id: 'f5', name: 'Holloway — Proposal.docx', type: 'document', size: '1.2 MB', modified: '2025-06-25', clientId: 'c5', starred: true },
  { id: 'f6', name: 'Q2 — Expense Report.xlsx', type: 'spreadsheet', size: '480 KB', modified: '2025-06-24', starred: false },
  { id: 'f7', name: 'Olive & Vine — Moodboard.zip', type: 'archive', size: '156 MB', modified: '2025-06-22', clientId: 'c6', projectName: 'Olive & Vine Identity', starred: false },
  { id: 'f8', name: 'Brand System — Logo Files.zip', type: 'archive', size: '42 MB', modified: '2025-06-20', clientId: 'c1', projectName: 'Northwind Brand System', starred: false },
  { id: 'f9', name: 'Bloom — Wireframes.fig', type: 'design', size: '18.4 MB', modified: '2025-06-18', clientId: 'c8', projectName: 'Bloom Academy Redesign', starred: false },
  { id: 'f10', name: 'Mood — Color Studies.png', type: 'image', size: '6.7 MB', modified: '2025-06-15', starred: false },
  { id: 'f11', name: 'Process — Discovery Recording.mp4', type: 'video', size: '420 MB', modified: '2025-06-12', clientId: 'c5', starred: false },
  { id: 'f12', name: 'Contract — Northwind MSA.pdf', type: 'pdf', size: '820 KB', modified: '2025-06-01', clientId: 'c1', starred: false },
]

export const payments: Payment[] = [
  { id: 'pay1', invoiceNumber: 'INV-2025-022', clientName: 'Saffron Health', clientColor: 'oklch(0.6 0.11 70)', amount: 6800, method: 'stripe', date: '2025-05-26', status: 'completed', fee: 199 },
  { id: 'pay2', invoiceNumber: 'INV-2025-021', clientName: 'Hanami Tea Co.', clientColor: 'oklch(0.65 0.13 25)', amount: 5400, method: 'wise', date: '2025-05-22', status: 'completed', fee: 32 },
  { id: 'pay3', invoiceNumber: 'INV-2025-020', clientName: 'Northwind Studio', clientColor: 'oklch(0.55 0.12 145)', amount: 4200, method: 'bank', date: '2025-05-27', status: 'completed', fee: 0 },
  { id: 'pay4', invoiceNumber: 'INV-2025-019', clientName: 'Atelier Lumière', clientColor: 'oklch(0.55 0.1 230)', amount: 3900, method: 'stripe', date: '2025-05-02', status: 'completed', fee: 114 },
  { id: 'pay5', invoiceNumber: 'INV-2025-018', clientName: 'Bloom Academy', clientColor: 'oklch(0.65 0.14 340)', amount: 4500, method: 'paypal', date: '2025-04-28', status: 'completed', fee: 131 },
  { id: 'pay6', invoiceNumber: 'INV-2025-024', clientName: 'Northwind Studio', clientColor: 'oklch(0.55 0.12 145)', amount: 4200, method: 'bank', date: '2025-06-26', status: 'pending', fee: 0 },
]

export const contracts: Contract[] = [
  { id: 'ct1', title: 'Northwind — Brand Retainer', clientId: 'c1', clientName: 'Northwind Studio', clientColor: 'oklch(0.55 0.12 145)', type: 'retainer', status: 'active', value: 50400, startDate: '2025-01-01', endDate: '2025-12-31', signedDate: '2024-12-20' },
  { id: 'ct2', title: 'Hanami — Packaging Project', clientId: 'c2', clientName: 'Hanami Tea Co.', clientColor: 'oklch(0.65 0.13 25)', type: 'fixed', status: 'active', value: 12000, startDate: '2025-05-10', endDate: '2025-07-05', signedDate: '2025-05-05' },
  { id: 'ct3', title: 'Atelier — Website Design', clientId: 'c3', clientName: 'Atelier Lumière', clientColor: 'oklch(0.55 0.1 230)', type: 'fixed', status: 'active', value: 18000, startDate: '2025-06-01', endDate: '2025-09-30', signedDate: '2025-05-22' },
  { id: 'ct4', title: 'Saffron — Telemedicine UI', clientId: 'c4', clientName: 'Saffron Health', clientColor: 'oklch(0.6 0.11 70)', type: 'fixed', status: 'active', value: 15000, startDate: '2025-02-15', endDate: '2025-06-30', signedDate: '2025-02-10' },
  { id: 'ct5', title: 'Olive & Vine — Identity', clientId: 'c6', clientName: 'Olive & Vine', clientColor: 'oklch(0.55 0.1 150)', type: 'fixed', status: 'sent', value: 9800, startDate: '2025-06-20', endDate: '2025-09-10' },
  { id: 'ct6', title: 'Holloway — MSA', clientId: 'c5', clientName: 'Holloway & Sons', clientColor: 'oklch(0.5 0.08 300)', type: 'msa', status: 'draft', value: 0, startDate: '2025-07-01', endDate: '2026-06-30' },
  { id: 'ct7', title: 'Bloom — Redesign', clientId: 'c8', clientName: 'Bloom Academy', clientColor: 'oklch(0.65 0.14 340)', type: 'hourly', status: 'active', value: 12750, startDate: '2025-04-15', endDate: '2025-08-20', signedDate: '2025-04-10' },
  { id: 'ct8', title: 'Fjord Labs — Marketing Site', clientId: 'c7', clientName: 'Fjord Labs', clientColor: 'oklch(0.6 0.1 200)', type: 'fixed', status: 'expired', value: 15400, startDate: '2024-09-15', endDate: '2024-12-20', signedDate: '2024-09-10' },
]

// Analytics data
export const revenueData = [
  { month: 'Jan', revenue: 11200, expense: 480 },
  { month: 'Feb', revenue: 14600, expense: 520 },
  { month: 'Mar', revenue: 13200, expense: 510 },
  { month: 'Apr', revenue: 17800, expense: 690 },
  { month: 'May', revenue: 21400, expense: 720 },
  { month: 'Jun', revenue: 14200, expense: 850 },
]

export const hoursByDay = [
  { day: 'Mon', hours: 7.5 },
  { day: 'Tue', hours: 8.2 },
  { day: 'Wed', hours: 6.4 },
  { day: 'Thu', hours: 8.8 },
  { day: 'Fri', hours: 5.6 },
  { day: 'Sat', hours: 2.1 },
  { day: 'Sun', hours: 0.4 },
]

export const projectDistribution = [
  { name: 'Northwind', value: 38, color: 'oklch(0.55 0.12 145)' },
  { name: 'Hanami', value: 22, color: 'oklch(0.65 0.13 25)' },
  { name: 'Atelier', value: 18, color: 'oklch(0.55 0.1 230)' },
  { name: 'Saffron', value: 14, color: 'oklch(0.6 0.11 70)' },
  { name: 'Other', value: 8, color: 'oklch(0.5 0.005 90)' },
]

export const clientRevenueData = [
  { client: 'Northwind', revenue: 42800, color: 'oklch(0.55 0.12 145)' },
  { client: 'Atelier Lumière', revenue: 31200, color: 'oklch(0.55 0.1 230)' },
  { client: 'Saffron Health', revenue: 24600, color: 'oklch(0.6 0.11 70)' },
  { client: 'Hanami Tea', revenue: 18650, color: 'oklch(0.65 0.13 25)' },
  { client: 'Bloom Academy', revenue: 12750, color: 'oklch(0.65 0.14 340)' },
]
