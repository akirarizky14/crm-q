import { apiFetch } from './client'

export interface VehicleCategoryItem {
  id: string
  name: string
  /** How many vehicles use this category. */
  vehicleCount: number
}

export function fetchVehicleCategories() {
  return apiFetch<VehicleCategoryItem[]>('/api/vehicle-categories')
}

export function createVehicleCategory(name: string) {
  return apiFetch<VehicleCategoryItem>('/api/vehicle-categories', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

/** Renaming also moves the category's vehicles to the new name. */
export function renameVehicleCategory(id: string, name: string) {
  return apiFetch<VehicleCategoryItem>(`/api/vehicle-categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

/** Fails (409) while vehicles still use the category. */
export function deleteVehicleCategory(id: string) {
  return apiFetch<void>(`/api/vehicle-categories/${id}`, { method: 'DELETE' })
}

export function reorderVehicleCategories(ids: string[]) {
  return apiFetch<void>('/api/vehicle-categories/order', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
  })
}
