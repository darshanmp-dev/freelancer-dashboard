# Solo - The Freelance OS

Solo is a local-first business workspace for freelancers. It brings the core parts of a solo service business into one dashboard: clients, projects, tasks, time tracking, meetings, notes, invoices, payments, contracts, leads, files, analytics, and goals.

The project is built as a realistic product prototype. It has authentication, seeded demo users, per-user data isolation, a responsive app shell, keyboard shortcuts, command palette navigation, and a full IndexedDB-backed data layer that runs in the browser.

## What This Project Does

Solo helps a freelancer manage work from first lead to final payment:

- Track clients, contacts, project status, budgets, and outstanding balances.
- Organize project work with tasks, priorities, estimates, and progress.
- Log billable time and connect work back to clients and projects.
- Manage meetings, calendar events, notes, documents, and files.
- Create and monitor invoices, payments, expenses, and contracts.
- Review business health through dashboard cards, analytics, notifications, and goals.
- Try the product with deterministic demo data for multiple freelancer profiles.

## Main Features

### Workspace

- Dashboard summary for revenue, tasks, projects, time, and activity.
- Notifications view with read/unread state.
- Analytics view for business reporting and charts.
- Goals view for revenue, hours, clients, projects, and personal targets.

### Work Management

- Clients with status, location, tags, billing totals, and project counts.
- Projects with client links, budget, rate, progress, status, and deadlines.
- Tasks with Kanban-style statuses, priorities, estimates, tags, and assignees.
- Time tracking for billable and non-billable work.
- Calendar and meetings for scheduled work, reviews, demos, and reminders.

### Communication And Knowledge

- Messages between seeded freelancer users.
- Markdown notes with tags, pinning, and project context.
- Knowledge base articles for reusable process documentation.
- Documents and files views for business assets.

### Business Operations

- Invoices with line items, issue dates, due dates, paid dates, and statuses.
- Expenses with categories, vendors, deductibility, and reimbursement flags.
- Contracts with client, type, value, status, and date information.
- Payments with method, status, amount, fees, and invoice references.
- Leads with stage, value, source, probability, and next step.

### App Experience

- Landing page, login page, registration page, and authenticated workspace.
- Light, dark, and system theme support.
- Responsive sidebar, mobile navigation, and mobile bottom bar.
- Command palette for fast navigation and creation.
- Keyboard shortcuts for switching views and opening create flows.
- Per-tab session behavior using `sessionStorage`.
- Browser-local persistence using IndexedDB.

## Demo Data

On first launch, the app seeds IndexedDB with realistic demo data for 12 freelancer profiles. Each user has their own clients, projects, tasks, invoices, payments, files, goals, messages, and related records. Records include `ownerId` so each logged-in user sees their own workspace data.

The seed generator is deterministic, so resetting and reseeding produces the same demo dataset.

Common demo accounts:

- `alex@chen.dev`
- `mira@studiomira.co`
- `sarah@williamsux.com`
- `david@kumardesign.studio`

All seeded demo users use:

```text
demo123
```

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Radix UI / shadcn-style components
- Zustand for UI and auth state
- IndexedDB for browser-local persistence
- Repository pattern for typed CRUD access
- Prisma scripts and schema are included for database workflows, but the active app data layer is currently IndexedDB

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Build for production:

```bash
npm run build
```

Start the production build:

```bash
npm run start
```

## Scripts

- `npm run dev` - start the local Next.js dev server on port 3000.
- `npm run build` - generate Prisma client and build the Next.js app.
- `npm run start` - start the production Next.js server.
- `npm run lint` - run ESLint.
- `npm run db:generate` - generate Prisma client.
- `npm run db:push` - push Prisma schema changes.
- `npm run db:migrate` - run Prisma migrations in development.
- `npm run db:reset` - reset Prisma migrations.

## Project Structure

```text
src/app                 Next.js routes, metadata, layout, landing, auth, and app entry
src/components/layout   App shell, sidebar, topbar, command palette, mobile navigation
src/components/views    Main product modules for each workspace area
src/components/common   Shared dialogs, forms, charts, editor, and utility UI
src/components/ui       Reusable base UI components
src/hooks               Data and interaction hooks
src/lib/db              IndexedDB connection, repositories, and seed orchestration
src/lib/services        Auth service
src/lib                 Types, app store, auth store, navigation, utilities, shortcuts
prisma                  Prisma schema
public                  Static assets
examples                Example websocket snippets
```

## Data And Auth Notes

This is a browser-local prototype. App data lives in IndexedDB, while the active auth session is stored in `sessionStorage` so each browser tab can have an independent login.

Demo passwords are stored in browser data for prototype behavior. For production, replace the demo auth service with server-side authentication, hashed passwords, and a real database-backed API.
