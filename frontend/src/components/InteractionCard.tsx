import type {
  AffordabilityResult,
  InteractionResult,
} from '../types'
import { DrugChip } from './DrugChip'

function riskStyles(level: string) {
  const l = level.toLowerCase()
  if (l === 'critical')
    return {
      bg: 'var(--critical-red)',
      text: 'white',
      border: 'var(--critical-red)',
      pulse: true,
    }
  if (l === 'high')
    return { bg: 'var(--high-amber)', text: 'white', border: 'var(--high-amber)', pulse: false }
  if (l === 'moderate')
    return {
      bg: 'var(--moderate-yellow)',
      text: 'var(--gray-800)',
      border: 'var(--moderate-yellow)',
      pulse: false,
    }
  if (l === 'low')
    return { bg: 'var(--low-gray)', text: 'white', border: 'var(--low-gray)', pulse: false }
  return { bg: 'var(--gray-500)', text: 'white', border: 'var(--gray-500)', pulse: false }
}

function affordabilityFor(
  drug: string,
  aff: AffordabilityResult[] | undefined
): AffordabilityResult | undefined {
  if (!aff) return undefined
  const d = drug.toLowerCase()
  return aff.find((x) => x.interaction_drug.toLowerCase() === d)
}

type Props = {
  interaction: InteractionResult
  affordability: AffordabilityResult[] | undefined
}

export function InteractionCard({ interaction, affordability }: Props) {
  const rs = riskStyles(interaction.risk_level)
  const affRow = affordabilityFor(interaction.drug_name, affordability)
  const rankedAlternatives = affRow?.ranked_alternatives ?? []

  const perp = interaction.perpetrator_drug
  const strength = interaction.perpetrator_strength || ''

  return (
    <article
      className={`mb-4 rounded-xl border-l-4 bg-white p-6 shadow-[var(--card-shadow)] ${rs.pulse ? 'animate-pulse-border border-l-[var(--critical-red)]' : ''}`}
      style={
        rs.pulse
          ? undefined
          : {
              borderLeftColor: rs.border,
            }
      }
    >
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span
            className="rounded-md px-3 py-1 text-[12px] font-bold"
            style={{ background: rs.bg, color: rs.text }}
          >
            {interaction.risk_level.toUpperCase()}
          </span>
          <span className="text-[16px] font-bold text-[var(--gray-800)]">
            {interaction.drug_name}
          </span>
          <span className="text-[var(--gray-200)]">|</span>
          <span className="text-[var(--gray-500)]">{interaction.enzyme_name}</span>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded bg-[var(--safe-green-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--safe-green)]">
            {interaction.baseline_phenotype}
          </span>
          <span className="text-[var(--gray-500)]">→</span>
          <span className="rounded bg-[var(--critical-red-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--critical-red)]">
            {interaction.effective_phenotype}
          </span>
          <span className="font-mono text-[13px] text-[var(--gray-800)]">
            {(interaction.baseline_activity_score ?? '—').toString()} →{' '}
            {(interaction.effective_activity_score ?? '—').toString()}
          </span>
        </div>

        <p className="mb-3 text-sm italic text-[var(--gray-500)]">
          {perp ? (
            <>
              Caused by: {perp}
              {strength
                ? ` (${strength} ${interaction.enzyme_name} inhibitor)`
                : ` (${interaction.enzyme_name})`}
            </>
          ) : (
            'Genotypic risk (no drug interaction required)'
          )}
        </p>

        <p className="text-[14px] leading-relaxed text-[var(--gray-800)]">
          {interaction.clinical_consequence}
        </p>
      </section>

      <section className="mt-4 rounded-lg bg-[var(--gray-50)] p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-bold text-[var(--gray-800)]">
              Alternative Medications
            </h3>
            <div className="space-y-2">
              {(rankedAlternatives.length > 0
                ? rankedAlternatives
                : (interaction.alternative_drugs || []).map((drug_name, index) => ({
                    drug_name,
                    affordability_rank: index + 1,
                    covered: false,
                    tier: null,
                    tier_label: null,
                    prior_auth_required: false,
                  }))
              ).map((alt) => {
                const parts = []
                if (alt.covered) {
                  parts.push(alt.tier != null ? `Tier ${alt.tier}` : 'Covered')
                } else {
                  parts.push('Not covered')
                }
                if (alt.prior_auth_required) parts.push('PA')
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
                          {parts.join(' · ')}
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
          </div>
          {(interaction.perpetrator_alternatives || []).length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-bold text-[var(--gray-800)]">
                Consider Replacing {interaction.perpetrator_drug || 'perpetrator'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {interaction.perpetrator_alternatives.map((d) => (
                  <DrugChip key={d} label={d} accent="perp" />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </article>
  )
}
