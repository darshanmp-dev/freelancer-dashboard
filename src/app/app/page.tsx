'use client'

import * as React from 'react'
import { AppShell } from '@/components/layout/app-shell'
import { useAppStore } from '@/lib/store'
import { useAuth } from '@/lib/auth-store'
import { useRouter } from 'next/navigation'
import { useDatabase } from '@/components/providers/database-provider'
import { DashboardView } from '@/components/views/dashboard'
import { ClientsView } from '@/components/views/clients'
import { ProjectsView } from '@/components/views/projects'
import { TasksView } from '@/components/views/tasks'
import { TimeTrackingView } from '@/components/views/time-tracking'
import { CalendarView } from '@/components/views/calendar'
import { MeetingsView } from '@/components/views/meetings'
import { MessagesView } from '@/components/views/messages'
import { NotesView } from '@/components/views/notes'
import { KnowledgeView } from '@/components/views/knowledge'
import { DocumentsView } from '@/components/views/documents'
import { InvoicesView } from '@/components/views/invoices'
import { ExpensesView } from '@/components/views/expenses'
import { ContractsView } from '@/components/views/contracts'
import { LeadsView } from '@/components/views/leads'
import { PaymentsView } from '@/components/views/payments'
import { FilesView } from '@/components/views/files'
import { NotificationsView } from '@/components/views/notifications'
import { AnalyticsView } from '@/components/views/analytics'
import { GoalsView } from '@/components/views/goals'
import { SettingsView } from '@/components/views/settings'

export default function AppPage() {
  const currentView = useAppStore((s) => s.currentView)
  const { user, isAuthenticated, restoreSession } = useAuth()
  const { status: dbStatus } = useDatabase()
  const router = useRouter()
  const [checked, setChecked] = React.useState(false)

  React.useEffect(() => {
    // Wait for DB to be ready, then restore session from IndexedDB
    if (dbStatus !== 'ready') return
    const timer = setTimeout(async () => {
      // First check if already authenticated from persisted state
      if (useAuth.getState().isAuthenticated && useAuth.getState().user) {
        setChecked(true)
        return
      }
      // Try to restore session from IndexedDB
      const restored = await restoreSession()
      if (!restored) {
        router.replace('/login')
      }
      setChecked(true)
    }, 200)
    return () => clearTimeout(timer)
  }, [router, dbStatus, restoreSession])

  if (!checked || !isAuthenticated || dbStatus !== 'ready') {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="size-6 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </div>
    )
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return <DashboardView />
      case 'clients': return <ClientsView />
      case 'projects': return <ProjectsView />
      case 'tasks': return <TasksView />
      case 'time': return <TimeTrackingView />
      case 'calendar': return <CalendarView />
      case 'meetings': return <MeetingsView />
      case 'messages': return <MessagesView />
      case 'notes': return <NotesView />
      case 'knowledge': return <KnowledgeView />
      case 'documents': return <DocumentsView />
      case 'invoices': return <InvoicesView />
      case 'expenses': return <ExpensesView />
      case 'contracts': return <ContractsView />
      case 'leads': return <LeadsView />
      case 'payments': return <PaymentsView />
      case 'files': return <FilesView />
      case 'notifications': return <NotificationsView />
      case 'analytics': return <AnalyticsView />
      case 'goals': return <GoalsView />
      case 'settings': return <SettingsView />
      default: return <DashboardView />
    }
  }

  return (
    <AppShell>
      <React.Suspense fallback={null}>
        <div key={currentView} className="animate-in-fade">
          <ScrollReset view={currentView} />
          {renderView()}
        </div>
      </React.Suspense>
    </AppShell>
  )
}

/** Scrolls the main content area to top whenever the view changes. */
function ScrollReset({ view }: { view: string }) {
  React.useEffect(() => {
    const main = document.querySelector('main')
    if (main) main.scrollTo(0, 0)
  }, [view])
  return null
}
