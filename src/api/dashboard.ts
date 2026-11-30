import { apiFetch } from './client'
import type { StatSummary, InteractionItem, FunnelStage, CalendarTask } from '../data/mock'

export interface DashboardSummary {
  stats: StatSummary[]
  interactionHistory: InteractionItem[]
  funnelStages: FunnelStage[]
  funnelTotal: string
  calendarMonth: string
  /** Number of days in calendarMonth. */
  calendarDays?: number
  calendarTasks: CalendarTask[]
}

export function fetchDashboardSummary() {
  return apiFetch<DashboardSummary>('/api/dashboard/summary')
}
