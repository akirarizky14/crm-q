import type { CSSProperties } from 'react'
import './ui.css'

interface SkeletonProps {
  width?: CSSProperties['width']
  height?: CSSProperties['height']
  /** Defaults to a small rounded rectangle; pass '50%' for a circle. */
  radius?: CSSProperties['borderRadius']
  className?: string
  /** For use on dark cards. */
  tone?: 'light' | 'dark'
}

/** A shimmering placeholder shown while content loads. */
export function Skeleton({ width = '100%', height = 12, radius, className = '', tone = 'light' }: SkeletonProps) {
  return (
    <span
      className={`skeleton skeleton-${tone} ${className}`}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}

/** Several text-line placeholders; the last one is shorter, like a paragraph. */
export function SkeletonLines({ lines = 3, gap = 8 }: { lines?: number; gap?: number }) {
  return (
    <span className="skeleton-lines" style={{ gap }} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 && lines > 1 ? '60%' : '100%'} />
      ))}
    </span>
  )
}
