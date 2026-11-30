import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GripVertical, Pencil, Plus, Tags, Users } from 'lucide-react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { type Vehicle, type VehicleStatus } from '../data/mock'
import { formatRupiah } from '../lib/format'
import { VehicleCategoryIcon } from '../lib/vehicleIcons'
import { fetchVehicles, createVehicle, updateVehicle, deleteVehicle, reorderVehicles } from '../api/vehicles'
import { fetchVehicleCategories, type VehicleCategoryItem } from '../api/vehicleCategories'
import { CategoryManagerModal } from '../components/fleet/CategoryManagerModal'
import { VehicleFormModal } from '../components/fleet/VehicleFormModal'
import './FleetPage.css'

const STATUS_TONE: Record<VehicleStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  Tersedia: 'success',
  Disewa: 'warning',
  Maintenance: 'danger',
  Terjual: 'neutral',
}

interface VehicleCardProps {
  vehicle: Vehicle
  onOpen: () => void
  onEdit: () => void
}

/** A fleet card that can be dragged to change the order on crowncar.id. */
function SortableVehicleCard({ vehicle: v, onOpen, onEdit }: VehicleCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: v.id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 5 : undefined }}
      className={`fleet-sortable${isDragging ? ' is-dragging' : ''}`}
      {...attributes}
      {...listeners}
    >
      <Card className="fleet-card fleet-card-clickable" onClick={onOpen}>
        <div className="fleet-card-media">
          {v.image ? (
            <img src={v.image} alt={v.name} className="fleet-media-image" draggable={false} />
          ) : (
            <>
              <span className="fleet-media-glow" />
              <VehicleCategoryIcon category={v.category} size={64} className="fleet-media-icon" />
            </>
          )}
          <span className="fleet-media-badge">
            <Badge tone={STATUS_TONE[v.status]}>{v.status}</Badge>
          </span>
          <span className="fleet-drag-handle" title="Seret untuk mengubah urutan" aria-hidden="true">
            <GripVertical size={14} />
          </span>
          <button
            type="button"
            className="fleet-edit-btn"
            onClick={(e) => {
              e.stopPropagation()
              onEdit()
            }}
            onPointerDown={(e) => e.stopPropagation()}
            title="Edit armada"
          >
            <Pencil size={13} />
          </button>
        </div>
        <div className="fleet-card-body">
          <h3>{v.name}</h3>
          <span className="fleet-category">
            {v.category}
            {!v.showOnWebsite && <span className="fleet-hidden-tag"> · tidak tampil di website</span>}
          </span>
          <div className="fleet-meta">
            <span>{v.plate}</span>
            <span className="fleet-meta-sep">•</span>
            <span>
              <Users size={12} /> {v.seats} kursi
            </span>
          </div>
          <div className="fleet-rate">
            <strong>{formatRupiah(v.monthlyRate)}</strong>
            <span>/bulan</span>
          </div>
        </div>
      </Card>
    </div>
  )
}

export function FleetPage() {
  const navigate = useNavigate()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [categories, setCategories] = useState<VehicleCategoryItem[]>([])
  const [showCategories, setShowCategories] = useState(false)
  const sensors = useSensors(
    // A short drag threshold keeps a plain click opening the vehicle.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formTarget, setFormTarget] = useState<Vehicle | null | undefined>(undefined)

  function load() {
    fetchVehicles()
      .then(setVehicles)
      .catch(() => setError('Gagal memuat data armada dari server.'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  function loadCategories() {
    fetchVehicleCategories()
      .then(setCategories)
      .catch(() => setError('Gagal memuat kategori armada.'))
  }

  useEffect(loadCategories, [])

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = vehicles.findIndex((v) => v.id === active.id)
    const to = vehicles.findIndex((v) => v.id === over.id)
    const next = arrayMove(vehicles, from, to)
    setVehicles(next)
    reorderVehicles(next.map((v) => v.id)).catch(() => {
      setError('Gagal menyimpan urutan armada.')
      load()
    })
  }

  const counts = vehicles.reduce(
    (acc, v) => {
      acc[v.status] += 1
      return acc
    },
    { Tersedia: 0, Disewa: 0, Maintenance: 0, Terjual: 0 } as Record<VehicleStatus, number>,
  )

  function handleSaveVehicle(vehicle: Omit<Vehicle, 'createdAt'>) {
    const request = vehicle.id ? updateVehicle(vehicle.id, vehicle) : createVehicle(vehicle)
    request
      .then(() => {
        load()
        loadCategories() // vehicle counts per category
        setFormTarget(undefined)
      })
      .catch(() => setError('Gagal menyimpan armada.'))
  }

  function handleDeleteVehicle(id: string) {
    deleteVehicle(id)
      .then(() => {
        load()
        setFormTarget(undefined)
      })
      .catch(() => setError('Gagal menghapus armada.'))
  }

  return (
    <div className="fleet">
      {error && <p className="login-error">{error}</p>}

      <div className="fleet-toolbar">
        <Button type="button" onClick={() => setFormTarget(null)}>
          <Plus size={15} /> Tambah Armada
        </Button>
        <Button type="button" variant="ghost" onClick={() => setShowCategories(true)}>
          <Tags size={15} /> Kelola Kategori
        </Button>
        {!loading && vehicles.length > 1 && (
          <span className="fleet-order-hint">Seret kartu untuk mengatur urutan mobil di crowncar.id</span>
        )}
      </div>

      <section className="fleet-stat-row">
        <Card className="fleet-stat">
          <span className="fleet-stat-label">Total Armada</span>
          {loading ? <Skeleton width={40} height={22} /> : <strong>{vehicles.length}</strong>}
        </Card>
        <Card className="fleet-stat">
          <span className="fleet-stat-label">Tersedia</span>
          {loading ? <Skeleton width={40} height={22} /> : <strong className="text-success">{counts.Tersedia}</strong>}
        </Card>
        <Card className="fleet-stat">
          <span className="fleet-stat-label">Sedang Disewa</span>
          {loading ? <Skeleton width={40} height={22} /> : <strong className="text-warning">{counts.Disewa}</strong>}
        </Card>
        <Card className="fleet-stat">
          <span className="fleet-stat-label">Maintenance</span>
          {loading ? <Skeleton width={40} height={22} /> : <strong className="text-danger">{counts.Maintenance}</strong>}
        </Card>
      </section>

      <div className="fleet-grid" aria-busy={loading}>
        {loading &&
          Array.from({ length: 8 }, (_, i) => (
            <Card key={i} className="fleet-card">
              <Skeleton height={128} radius={0} />
              <div className="fleet-card-body">
                <Skeleton width="75%" height={13} />
                <Skeleton width="35%" height={10} />
                <Skeleton width="55%" height={10} />
                <Skeleton width="45%" height={14} />
              </div>
            </Card>
          ))}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={vehicles.map((v) => v.id)} strategy={rectSortingStrategy}>
            {vehicles.map((v) => (
              <SortableVehicleCard
                key={v.id}
                vehicle={v}
                onOpen={() => navigate(`/fleet/${v.id}`)}
                onEdit={() => setFormTarget(v)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      {formTarget !== undefined && (
        <VehicleFormModal
          vehicle={formTarget}
          categories={categories.map((c) => c.name)}
          onClose={() => setFormTarget(undefined)}
          onSave={handleSaveVehicle}
          onDelete={handleDeleteVehicle}
        />
      )}

      {showCategories && (
        <CategoryManagerModal
          categories={categories}
          onClose={() => setShowCategories(false)}
          onChange={(next) => {
            setCategories(next)
            load() // a rename also renames the vehicles' category
          }}
        />
      )}
    </div>
  )
}
