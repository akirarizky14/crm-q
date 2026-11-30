import { useEffect, useState } from 'react'
import { ArrowUpRight, MoreHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { IconButton } from '../components/ui/IconButton'
import { AvatarStack } from '../components/ui/Avatar'
import { Skeleton } from '../components/ui/Skeleton'
import { LeadSpotlight, LeadSpotlightSkeleton } from '../components/dashboard/LeadSpotlight'
import { fetchDashboardSummary, type DashboardSummary } from '../api/dashboard'
import './DashboardPage.css'

function DashboardSkeleton() {
  return (
    <div className="dashboard" aria-busy="true" aria-label="Memuat dashboard">
      <section className="stat-row">
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i} className="stat-card">
            <Skeleton width="50%" height={26} />
            <Skeleton width="70%" height={11} />
          </Card>
        ))}
      </section>
      <div className="dashboard-grid">
        <div className="dashboard-main">
          <Card className="section-card">
            <Skeleton width="30%" height={15} />
            <div className="interaction-grid">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} height={130} radius="var(--radius-md)" />
              ))}
            </div>
          </Card>
          <div className="dashboard-row">
            <Card className="section-card">
              <Skeleton width="40%" height={15} />
              <Skeleton height={190} radius="var(--radius-md)" />
            </Card>
            <Card className="section-card">
              <Skeleton width="30%" height={15} />
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} height={10} />
              ))}
            </Card>
          </div>
        </div>
        <div className="dashboard-side">
          <LeadSpotlightSkeleton />
        </div>
      </div>
    </div>
  )
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDashboardSummary()
      .then(setData)
      .catch(() => setError('Gagal memuat data dashboard dari server.'))
      .finally(() => setLoading(false))
  }, [])

  /** Refresh the numbers in place (no skeleton) after a lead is edited from the side panel. */
  function refreshSummary() {
    fetchDashboardSummary()
      .then(setData)
      .catch(() => {})
  }

  if (loading) {
    return <DashboardSkeleton />
  }

  if (error || !data) {
    return <p className="login-error">{error || 'Gagal memuat data dashboard.'}</p>
  }

  const { stats, interactionHistory, funnelStages, funnelTotal, calendarMonth, calendarDays, calendarTasks } = data
  // Older API versions don't send calendarDays; fall back to the current month's length.
  const now = new Date()
  const daysInMonth = calendarDays || new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  return (
    <div className="dashboard">
      <section className="stat-row">
        {stats.map((s) => (
          <Card key={s.label} className="stat-card">
            <div className="stat-value">{s.value}</div>
            <div className="stat-sub">
              {s.delta && <span className="stat-delta">{s.delta}</span>}
              {s.sub}
            </div>
          </Card>
        ))}
      </section>

      <div className="dashboard-grid">
        <div className="dashboard-main">
          <Card className="section-card">
            <div className="section-head">
              <h3>Riwayat Kontrak</h3>
              <div className="section-head-actions">
                <IconButton title="Lainnya">
                  <MoreHorizontal size={16} />
                </IconButton>
                <IconButton title="Buka">
                  <ArrowUpRight size={16} />
                </IconButton>
              </div>
            </div>
            <div className="interaction-grid">
              {interactionHistory.map((item) => (
                <div key={item.id} className={`interaction-tile tile-${item.variant}`}>
                  <div className="tile-top">
                    <span className="tile-date">{item.date}</span>
                    <IconButton tone={item.variant === 'light' ? 'light' : 'dark'} title="Lainnya">
                      <MoreHorizontal size={14} />
                    </IconButton>
                  </div>
                  <div className="tile-body">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle}</span>
                  </div>
                  <div className="tile-bottom">
                    <span className="tile-amount">{item.amount}</span>
                    <AvatarStack labels={Array.from({ length: item.people }, (_, i) => item.title + i)} />
                  </div>
                </div>
              ))}
              {interactionHistory.length === 0 && <p className="kanban-empty">Belum ada riwayat kontrak.</p>}
            </div>
          </Card>

          <div className="dashboard-row">
            <Card className="section-card calendar-card">
              <div className="section-head">
                <h3>Jadwal Task</h3>
                <Link to="/tasks" className="section-link">
                  Lihat semua
                </Link>
              </div>
              <div className="calendar-month">{calendarMonth}</div>
              <div className="calendar-grid">
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                  const marked = calendarTasks.find((t) => t.day === day)
                  return (
                    <div key={day} className={`calendar-cell${marked ? ` marked-${marked.variant}` : ''}`}>
                      {day}
                    </div>
                  )
                })}
              </div>
            </Card>

            <Card className="section-card">
              <div className="section-head">
                <h3>Pipeline</h3>
                <IconButton title="Refresh">
                  <ArrowUpRight size={16} />
                </IconButton>
              </div>
              <div className="funnel-total">
                <span>Total Pipeline</span>
                <strong>{funnelTotal}</strong>
              </div>
              <div className="funnel-list">
                {funnelStages.map((stage) => (
                  <div key={stage.label} className="funnel-row">
                    <div className="funnel-row-head">
                      <span>{stage.label}</span>
                      <strong>{stage.amount}</strong>
                    </div>
                    <div className="funnel-bar-track">
                      <div className="funnel-bar-fill" style={{ width: `${stage.ratio * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        <div className="dashboard-side">
          <LeadSpotlight onLeadSaved={refreshSummary} />
        </div>
      </div>
    </div>
  )
}
