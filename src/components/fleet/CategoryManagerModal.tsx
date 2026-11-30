import { useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import {
  createVehicleCategory,
  deleteVehicleCategory,
  renameVehicleCategory,
  reorderVehicleCategories,
  type VehicleCategoryItem,
} from '../../api/vehicleCategories'
import './fleet-forms.css'

interface CategoryManagerModalProps {
  categories: VehicleCategoryItem[]
  onClose: () => void
  /** Called after every successful change with the new list. */
  onChange: (categories: VehicleCategoryItem[]) => void
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}

/** Add, rename, delete, and order the vehicle categories (the filter pills on crowncar.id). */
export function CategoryManagerModal({ categories, onClose, onChange }: CategoryManagerModalProps) {
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action: () => Promise<VehicleCategoryItem[]>, fallback: string) {
    setBusy(true)
    setError('')
    try {
      onChange(await action())
      return true
    } catch (err) {
      setError(errorMessage(err, fallback))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    const ok = await run(async () => [...categories, await createVehicleCategory(name)], 'Gagal menambah kategori.')
    if (ok) setNewName('')
  }

  async function handleRename(id: string) {
    const name = editName.trim()
    if (!name) return
    const ok = await run(async () => {
      const saved = await renameVehicleCategory(id, name)
      return categories.map((c) => (c.id === id ? saved : c))
    }, 'Gagal mengganti nama kategori.')
    if (ok) setEditingId(null)
  }

  function handleDelete(id: string) {
    setConfirmDeleteId(null)
    run(async () => {
      await deleteVehicleCategory(id)
      return categories.filter((c) => c.id !== id)
    }, 'Gagal menghapus kategori.')
  }

  function move(index: number, delta: -1 | 1) {
    const next = [...categories]
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    run(async () => {
      await reorderVehicleCategories(next.map((c) => c.id))
      return next
    }, 'Gagal menyimpan urutan kategori.')
  }

  return (
    <Modal title="Kelola Kategori" onClose={onClose}>
      <div className="category-manager">
        <p className="category-manager-hint">
          Kategori ini jadi filter di halaman mobil crowncar.id, sesuai urutan di bawah. Mengganti nama juga
          memindahkan semua armada di kategori itu.
        </p>

        {error && <p className="category-manager-error">{error}</p>}

        <ul className="category-list">
          {categories.map((c, i) => (
            <li key={c.id} className="category-row">
              {editingId === c.id ? (
                <form
                  className="category-edit"
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleRename(c.id)
                  }}
                >
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    autoFocus
                    maxLength={100}
                    aria-label="Nama kategori"
                  />
                  <button type="submit" className="category-icon-btn" title="Simpan" disabled={busy}>
                    <Check size={14} />
                  </button>
                  <button type="button" className="category-icon-btn" title="Batal" onClick={() => setEditingId(null)}>
                    <X size={14} />
                  </button>
                </form>
              ) : (
                <>
                  <div className="category-name">
                    <strong>{c.name}</strong>
                    <span>{c.vehicleCount} armada</span>
                  </div>
                  <div className="category-actions">
                    <button
                      type="button"
                      className="category-icon-btn"
                      title="Naikkan"
                      disabled={busy || i === 0}
                      onClick={() => move(i, -1)}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="category-icon-btn"
                      title="Turunkan"
                      disabled={busy || i === categories.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="category-icon-btn"
                      title="Ganti nama"
                      disabled={busy}
                      onClick={() => {
                        setEditingId(c.id)
                        setEditName(c.name)
                        setConfirmDeleteId(null)
                      }}
                    >
                      <Pencil size={14} />
                    </button>
                    {confirmDeleteId === c.id ? (
                      <button
                        type="button"
                        className="category-delete-confirm"
                        disabled={busy}
                        onClick={() => handleDelete(c.id)}
                      >
                        Yakin hapus?
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="category-icon-btn category-icon-btn-danger"
                        title={c.vehicleCount > 0 ? 'Masih dipakai armada' : 'Hapus'}
                        disabled={busy || c.vehicleCount > 0}
                        onClick={() => setConfirmDeleteId(c.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </>
              )}
            </li>
          ))}
          {categories.length === 0 && <li className="category-empty">Belum ada kategori.</li>}
        </ul>

        <form className="category-add" onSubmit={handleAdd}>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama kategori baru, mis. Luxury"
            maxLength={100}
            aria-label="Nama kategori baru"
          />
          <Button type="submit" disabled={busy || !newName.trim()}>
            <Plus size={14} /> Tambah
          </Button>
        </form>
      </div>
    </Modal>
  )
}
