import { CheckCircle2 } from 'lucide-react'
import { RISK_ORDER } from '../lib/constants'
import type { InsuranceScreeningResult, InteractionResult, PipelineResult } from '../types'
import { CostSummaryBanner } from './CostSummaryBanner'
import { InteractionCard } from './InteractionCard'

type Props = {
  pipeline: PipelineResult
  insurance: InsuranceScreeningResult | null
}

function sortInteractions(items: InteractionResult[]): InteractionResult[] {
  return [...items].sort((a, b) => {
    const oa = RISK_ORDER[a.risk_level] ?? 99
    const ob = RISK_ORDER[b.risk_level] ?? 99
    if (oa !== ob) return oa - ob
    return b.predicted_aucr - a.predicted_aucr
  })
}

export function RiskReport({ pipeline, insurance }: Props) {
  const sorted = sortInteractions(pipeline.interactions || [])

  if (sorted.length === 0) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 pb-16 pt-8">
        <div className="rounded-xl border border-[var(--gray-200)] bg-white p-12 text-center shadow-[var(--card-shadow)]">
          <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-[var(--safe-green)]" />
          <p className="text-[20px] font-bold text-[var(--safe-green)]">No Interactions Detected</p>
          <p className="mt-2 text-[var(--gray-500)]">
            All medications are compatible with this patient&apos;s pharmacogenomic profile.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-16 pt-8">
      <h1 className="mb-8 text-[24px] font-bold text-[var(--navy)]">Integrated Risk Report</h1>
      {sorted.map((it) => (
        <InteractionCard
          key={`${it.drug_name}-${it.enzyme_name}`}
          interaction={it}
          insurance={insurance}
          affordability={pipeline.affordability}
        />
      ))}
      {insurance && <CostSummaryBanner insurance={insurance} />}
    </div>
  )
}
