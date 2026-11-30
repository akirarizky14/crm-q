import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Car, Mail, Pencil, Phone, Search, Tag, Wallet, X } from 'lucide-react'
import { Card } from '../ui/Card'
import { IconButton } from '../ui/IconButton'
import { Avatar } from '../ui/Avatar'
import { Skeleton } from '../ui/Skeleton'
import { LeadFormModal } from '../tasks/LeadFormModal'
import { fetchLeadsPage, updateLead } from '../../api/leads'
import { formatDateTime, formatRupiah } from '../../lib/format'
import { TEMPERATURE_META, statusLabel } from '../../lib/leads'
import type { KanbanTask } from '../../data/mock'
import './lead-spotlight.css'

function waLink(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  return `https://wa.me/${normalized}`
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?'
}

const SEARCH_LIMIT = 8

export function LeadSpotlightSkeleton() {
  return (
    <>
      <Card variant="dark" className="contact-card">
        <Skeleton tone="dark" width={64} height={64} radius="50%" />
        <Skeleton tone="dark" width="55%" height={15} />
        <Skeleton tone="dark" width="75%" height={11} />
      </Card>
      <Card className="section-card detail-card">
        <Skeleton width="45%" height={14} />
        <Skeleton height={34} />
        <div className="detail-list">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="detail-row">
              <Skeleton width="30%" height={11} />
              <Skeleton width="40%" height={11} />
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

/** Side panel of the dashboard: pick any lead from Tasks and see its details. */
export function LeadSpotlight({ onLeadSaved }: { onLeadSaved?: () => void }) {
  const [lead, setLead] = useState<KanbanTask | null>(null)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<KanbanTask[]>([])
  const [searching, setSearching] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  // Start with the most recently updated lead.
  useEffect(() => {
    fetchLeadsPage({ page: 1, pageSize: 1 })
      .then((res) => setLead(res.items[0] ?? null))
      .catch(() => setLead(null))
      .finally(() => setLoading(false))
  }, [])

  // Search leads while the picker is open (debounced).
  useEffect(() => {
    if (!pickerOpen) return
    const timer = setTimeout(() => {
      setSearching(true)
      fetchLeadsPage({ page: 1, pageSize: SEARCH_LIMIT, search: query.trim() ? [query.trim()] : undefined })
        .then((res) => setResults(res.items))
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 250)
    return () => clearTimeout(timer)
  }, [query, pickerOpen])

  // Close the picker when clicking outside it.
  useEffect(() => {
    if (!pickerOpen) return
    function handleClick(e: MouseEvent) {
      if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [pickerOpen])

  function pick(next: KanbanTask) {
    setLead(next)
    setPickerOpen(false)
    setQuery('')
  }

  async function handleSave(task: KanbanTask) {
    try {
      const saved = await updateLead(task.id, task)
      setLead(saved)
      setEditing(false)
      onLeadSaved?.()
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Gagal menyimpan lead.', { cause: err })
    }
  }

  const picker = (
    <div className="lead-picker" ref={pickerRef}>
      <div className="lead-picker-input">
        <Search size={13} />
        <input
          type="text"
          value={query}
          placeholder="Pilih lead dari Tasks..."
          onFocus={() => {
            if (!pickerOpen) setSearching(true)
            setPickerOpen(true)
          }}
          onChange={(e) => {
            setQuery(e.target.value)
            setSearching(true)
            setPickerOpen(true)
          }}
        />
        {query && (
          <button
            type="button"
            title="Hapus pencarian"
            onClick={() => {
              setQuery('')
              setSearching(true)
            }}
          >
            <X size={12} />
          </button>
        )}
      </div>
      {pickerOpen && (
        <div className="lead-picker-results" role="listbox">
          {searching &&
            Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="lead-picker-skeleton">
                <Skeleton width="55%" height={11} />
                <Skeleton width="80%" height={9} />
              </div>
            ))}
          {!searching &&
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={item.id === lead?.id}
                className={`lead-picker-option${item.id === lead?.id ? ' is-selected' : ''}`}
                onClick={() => pick(item)}
              >
                <strong>{item.customer}</strong>
                <span>
                  {item.vehicle} · {statusLabel(item.status)}
                </span>
              </button>
            ))}
          {!searching && results.length === 0 && <p className="lead-picker-empty">Tidak ada lead yang cocok.</p>}
        </div>
      )}
    </div>
  )

  if (loading) {
    return <LeadSpotlightSkeleton />
  }

  if (!lead) {
    return (
      <Card className="section-card">
        <p className="kanban-empty">Belum ada lead di Tasks.</p>
      </Card>
    )
  }

  const temp = TEMPERATURE_META[lead.temperature]
  const TempIcon = temp.icon

  return (
    <>
      <Card variant="dark" className="contact-card">
        <div className="section-head-actions contact-card-actions">
          <IconButton
            tone="dark"
            title="Chat WhatsApp"
            disabled={!lead.phone}
            onClick={() => window.open(waLink(lead.phone), '_blank', 'noopener,noreferrer')}
          >
            <Phone size={15} />
          </IconButton>
        </div>
        <Avatar label={initials(lead.customer)} size={64} />
        <h3>{lead.customer}</h3>
        <p className="contact-role">
          {lead.title} — {statusLabel(lead.status)}
        </p>
        <span className={`lead-spotlight-temp ${temp.cssClass}`}>
          <TempIcon size={11} /> {temp.label}
        </span>
      </Card>

      <Card className="section-card detail-card">
        <div className="section-head">
          <h3>Detail Lead</h3>
          <IconButton title="Edit lead" onClick={() => setEditing(true)}>
            <Pencil size={15} />
          </IconButton>
        </div>
        {picker}
        <dl className="detail-list">
          <div className="detail-row">
            <dt>
              <Phone size={13} /> No. WhatsApp
            </dt>
            <dd>{lead.phone || '-'}</dd>
          </div>
          <div className="detail-row">
            <dt>
              <Mail size={13} /> Email
            </dt>
            <dd>{lead.email || '-'}</dd>
          </div>
          <div className="detail-row">
            <dt>
              <Car size={13} /> Mobil
            </dt>
            <dd>{lead.vehicle || '-'}</dd>
          </div>
          <div className="detail-row">
            <dt>
              <Tag size={13} /> Status
            </dt>
            <dd>{statusLabel(lead.status)}</dd>
          </div>
          <div className="detail-row">
            <dt>
              <Wallet size={13} /> Nilai
            </dt>
            <dd>{formatRupiah(lead.amount)}</dd>
          </div>
          <div className="detail-row">
            <dt>
              <Calendar size={13} /> Masuk
            </dt>
            <dd>{formatDateTime(lead.createdAt)}</dd>
          </div>
          <div className="detail-row">
            <dt>
              <Calendar size={13} /> Terakhir Update
            </dt>
            <dd>{formatDateTime(lead.updatedAt)}</dd>
          </div>
        </dl>
        <Link to="/tasks" className="section-link lead-spotlight-link">
          Buka di Tasks
        </Link>
      </Card>

      {editing && <LeadFormModal task={lead} onClose={() => setEditing(false)} onSave={handleSave} />}
    </>
  )
}
