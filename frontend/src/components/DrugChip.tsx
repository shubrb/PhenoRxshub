import type { ReactNode } from 'react'

type Props = {
  label: string
  sub?: ReactNode
  accent?: 'default' | 'perp'
  showCostDimmed?: boolean
}

export function DrugChip({ label, sub, accent = 'default', showCostDimmed }: Props) {
  return (
    <span
      className="group inline-flex cursor-default items-center gap-2 rounded-[20px] border border-[var(--gray-200)] bg-white px-4 py-1 text-sm shadow-sm transition-transform duration-200 hover:scale-[1.03] hover:shadow-md"
      style={
        accent === 'perp'
          ? { borderLeftWidth: 4, borderLeftColor: 'var(--insurance-purple)' }
          : undefined
      }
    >
      {label}
      {sub != null && (
        <span
          className={`text-xs text-[var(--gray-800)] transition-opacity group-hover:opacity-100 ${showCostDimmed ? 'opacity-70' : ''}`}
        >
          {sub}
        </span>
      )}
    </span>
  )
}
