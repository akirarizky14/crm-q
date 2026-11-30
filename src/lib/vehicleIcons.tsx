import { createElement, type ComponentType } from 'react'
import { CarFront, Heart, Briefcase, BatteryCharging } from 'lucide-react'

type IconProps = { size?: number; className?: string }

const ICONS: Record<string, ComponentType<IconProps>> = {
  'City Car': CarFront,
  Wedding: Heart,
  Corporate: Briefcase,
  'Electric Car': BatteryCharging,
}

/** Placeholder icon for a vehicle without a photo; categories added later get a plain car. */
export function VehicleCategoryIcon({ category, ...props }: IconProps & { category: string }) {
  return createElement(ICONS[category] ?? CarFront, props)
}
