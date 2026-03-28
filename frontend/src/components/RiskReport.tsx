import { CheckCircle2 } from 'lucide-react'
import { RISK_ORDER } from '../lib/constants'
import type {
  AffordabilityResult,
  InsuranceScreeningResult,
  InteractionResult,
  PipelineResult,
} from '../types'
import { CostSummaryBanner } from './CostSummaryBanner'

type Props = {
  pipeline: PipelineResult
  insurance: InsuranceScreeningResult | null
}

type InteractionGroup = {
  drug_name: string
  interactions: InteractionResult[]
  top: InteractionResult
  affordability?: AffordabilityResult
}

function sortInteractions(items: InteractionResult[]): InteractionResult[] {
  return [...items].sort((a, b) => {
    const oa = RISK_ORDER[a.risk_level] ?? 99
    const ob = RISK_ORDER[b.risk_level] ?? 99
    if (oa !== ob) return oa - ob
    return b.predicted_aucr - a.predicted_aucr
  })
}

function riskStyles(level: string) {
  const l = level.toLowerCase()
  if (l === 'critical') {
    return { bg: 'var(--critical-red)', text: 'white', border: 'var(--critical-red)' }
  }
  if (l === 'high') {
    return { bg: 'var(--high-amber)', text: 'white', border: 'var(--high-amber)' }
  }
  if (l === 'moderate') {
    return {
      bg: 'var(--moderate-yellow)',
      text: 'var(--gray-800)',
      border: 'var(--moderate-yellow)',
    }
  }
  if (l === 'low') {
    return { bg: 'var(--low-gray)', text: 'white', border: 'var(--low-gray)' }
  }
  return { bg: 'var(--gray-500)', text: 'white', border: 'var(--gray-500)' }
}

function groupInteractions(
  interactions: InteractionResult[],
  affordability: AffordabilityResult[]
): InteractionGroup[] {
  const affordabilityByDrug = new Map(
    affordability.map((a) => [a.interaction_drug.toLowerCase(), a] as const)
  )
  const grouped = new Map<string, InteractionResult[]>()

  for (const item of interactions) {
    const key = item.drug_name.toLowerCase()
    const bucket = grouped.get(key)
    if (bucket) bucket.push(item)
    else grouped.set(key, [item])
  }

  return [...grouped.values()]
    .map((items) => {
      const ordered = sortInteractions(items)
      return {
        drug_name: ordered[0].drug_name,
        interactions: ordered,
        top: ordered[0],
        affordability: affordabilityByDrug.get(ordered[0].drug_name.toLowerCase()),
      }
    })
    .sort((a, b) => {
      const oa = RISK_ORDER[a.top.risk_level] ?? 99
      const ob = RISK_ORDER[b.top.risk_level] ?? 99
      if (oa !== ob) return oa - ob
      return b.top.predicted_aucr - a.top.predicted_aucr
    })
}

function globalReplacementOptions(interactions: InteractionResult[]) {
  const byPerpetrator = new Map<string, { drug: string; alternatives: string[] }>()

  for (const item of interactions) {
    const drug = item.perpetrator_drug?.trim()
    if (!drug || !(item.perpetrator_alternatives || []).length) continue
    const key = drug.toLowerCase()
    const current = byPerpetrator.get(key) ?? { drug, alternatives: [] }
    const merged = new Set([...current.alternatives, ...item.perpetrator_alternatives])
    byPerpetrator.set(key, { drug, alternatives: [...merged] })
  }

  return [...byPerpetrator.values()]
}

export function RiskReport({ pipeline, insurance }: Props) {
  const sorted = sortInteractions(pipeline.interactions || [])
  const grouped = groupInteractions(sorted, pipeline.affordability || [])
  const replacementOptions = globalReplacementOptions(sorted)
  const hasCostData =
    insurance != null &&
    insurance.totalEstimatedMonthlyCost != null &&
    insurance.alternativeSavings.some((s) => s.monthlySavings != null)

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
      {replacementOptions.length > 0 && (
        <section className="mb-6 rounded-xl border border-[var(--gray-200)] bg-[var(--gray-50)] p-5 shadow-[var(--card-shadow)]">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--gray-500)]">
            Global Medication Optimization
          </p>
          <div className="mt-3 space-y-3">
            {replacementOptions.map((entry) => (
              <div key={entry.drug} className="rounded-lg bg-white p-4">
                <p className="text-sm font-semibold text-[var(--gray-800)]">
                  {entry.drug} is driving multiple interactions in this regimen.
                </p>
                <p className="mt-1 text-sm text-[var(--gray-500)]">
                  Consider alternatives: {entry.alternatives.join(', ')}.
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-5">
        {grouped.map((group) => {
          const rs = riskStyles(group.top.risk_level)
          const topAlternatives = group.affordability?.ranked_alternatives ?? []

          return (
            <article
              key={group.drug_name}
              className="rounded-xl border-l-4 bg-white p-6 shadow-[var(--card-shadow)]"
              style={{ borderLeftColor: rs.border }}
            >
              <header className="mb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className="rounded-md px-3 py-1 text-[12px] font-bold"
                    style={{ background: rs.bg, color: rs.text }}
                  >
                    {group.top.risk_level.toUpperCase()}
                  </span>
                  <h2 className="text-[22px] font-bold text-[var(--gray-800)]">{group.drug_name}</h2>
                </div>
                <p className="mt-3 text-[15px] text-[var(--gray-800)]">
                  {group.top.clinical_consequence}
                </p>
              </header>

              <section className="mb-5 rounded-lg bg-[var(--gray-50)] p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-[var(--gray-500)]">
                  Enzyme Findings
                </p>
                <div className="space-y-3">
                  {group.interactions.map((item) => {
                    const findingStyles = riskStyles(item.risk_level)
                    const cause =
                      item.perpetrator_drug != null
                        ? `${item.perpetrator_drug}${item.perpetrator_strength ? ` (${item.perpetrator_strength})` : ''}`
                        : 'Genotype only'
                    return (
                      <div
                        key={`${item.drug_name}-${item.enzyme_name}`}
                        className="rounded-lg border border-[var(--gray-200)] bg-white p-4"
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          <span
                            className="rounded-md px-2 py-1 text-[11px] font-bold"
                            style={{ background: findingStyles.bg, color: findingStyles.text }}
                          >
                            {item.risk_level.toUpperCase()}
                          </span>
                          <span className="text-sm font-semibold text-[var(--gray-800)]">
                            {item.enzyme_name}
                          </span>
                          <span className="text-sm text-[var(--gray-500)]">
                            {item.baseline_phenotype} → {item.effective_phenotype}
                          </span>
                        </div>
                        <p className="mt-2 text-sm italic text-[var(--gray-500)]">
                          Cause: {cause}
                        </p>
                        <p className="mt-2 text-sm text-[var(--gray-800)]">
                          {item.exposure_classification}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section className="rounded-lg bg-[var(--gray-50)] p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-[var(--gray-500)]">
                  Ranked Alternatives
                </p>
                <div className="space-y-2">
                  {(topAlternatives.length > 0
                    ? topAlternatives
                    : (group.top.alternative_drugs || []).map((drug_name, index) => ({
                        drug_name,
                        affordability_rank: index + 1,
                        covered: false,
                        tier: null,
                        tier_label: null,
                        prior_auth_required: false,
                      }))
                  ).map((alt) => {
                    const details = []
                    if (alt.tier != null) details.push(`Tier ${alt.tier}`)
                    if (alt.prior_auth_required) details.push('PA')
                    return (
                      <div
                        key={alt.drug_name}
                        className="flex items-center justify-between rounded-xl border border-[var(--gray-200)] bg-white px-4 py-3 shadow-sm"
                      >
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--navy)] text-xs font-bold text-white">
                            {alt.affordability_rank}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-[var(--gray-800)]">
                              {alt.drug_name}
                            </div>
                            <div className="text-xs text-[var(--gray-500)]">
                              {details.length > 0 ? details.join(' · ') : 'Coverage unknown'}
                            </div>
                          </div>
                        </div>
                        {alt.covered ? (
                          <span className="rounded-full bg-[var(--safe-green-bg)] px-3 py-1 text-xs font-bold text-[var(--safe-green)]">
                            Covered
                          </span>
                        ) : (
                          <span className="rounded-full bg-[var(--critical-red-bg)] px-3 py-1 text-xs font-bold text-[var(--critical-red)]">
                            Not covered
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            </article>
          )
        })}
      </div>
      {hasCostData && insurance && <CostSummaryBanner insurance={insurance} />}
    </div>
  )
}
