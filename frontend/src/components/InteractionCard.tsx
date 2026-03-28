import { ArrowRight } from 'lucide-react'
import type {
  AffordabilityResult,
  DrugCoverage,
  InsuranceScreeningResult,
  InteractionResult,
} from '../types'
import { DrugChip } from './DrugChip'
import { TierBadge } from './TierBadge'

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

function coverageFor(
  drug: string,
  list: DrugCoverage[] | undefined
): DrugCoverage | undefined {
  if (!list) return undefined
  const d = drug.toLowerCase()
  return list.find((x) => x.drugName.toLowerCase() === d)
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
  insurance: InsuranceScreeningResult | null
  affordability: AffordabilityResult[] | undefined
}

export function InteractionCard({ interaction, insurance, affordability }: Props) {
  const rs = riskStyles(interaction.risk_level)
  const affRow = affordabilityFor(interaction.drug_name, affordability)
  const topAlt = affRow?.ranked_alternatives?.[0]
  const covDrug = coverageFor(interaction.drug_name, insurance?.drugCoverages)
  const covAlt = topAlt ? coverageFor(topAlt.drug_name, insurance?.drugCoverages) : undefined

  const savingsEntry = insurance?.alternativeSavings.find(
    (s) => s.originalDrug.toLowerCase() === interaction.drug_name.toLowerCase()
  )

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
            <div className="flex flex-wrap gap-2">
              {(interaction.alternative_drugs || []).map((d) => {
                const c = coverageFor(d, insurance?.drugCoverages)
                const sub =
                  insurance && c?.estimatedMonthlyCost != null
                    ? `$${c.estimatedMonthlyCost}/mo`
                    : undefined
                return (
                  <DrugChip
                    key={d}
                    label={d}
                    sub={sub}
                    showCostDimmed={!!sub}
                  />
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

      {insurance && covDrug && (
        <section className="mt-4 flex flex-col gap-4 border-t border-[var(--gray-200)] pt-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Current</p>
            <p className="mt-1 text-sm font-bold text-[var(--gray-800)]">
              {interaction.drug_name} | <TierBadge tier={covDrug.tierLevel} /> |{' '}
              {covDrug.estimatedMonthlyCost != null
                ? `$${covDrug.estimatedMonthlyCost}/mo`
                : '—'}
              {covDrug.priorAuthRequired && (
                <span className="ml-2 rounded bg-[var(--high-amber-bg)] px-1 text-[10px] font-bold text-[var(--high-amber)]">
                  PA
                </span>
              )}
              {covDrug.stepTherapyRequired && (
                <span className="ml-2 rounded bg-blue-100 px-1 text-[10px] font-bold text-[var(--accent-blue)]">
                  ST
                </span>
              )}
            </p>
          </div>
          <ArrowRight className="hidden text-[var(--gray-400)] md:block" />
          <div>
            <p className="text-xs text-[var(--gray-500)]">Recommended</p>
            {topAlt && covAlt ? (
              <p className="mt-1 text-sm font-bold text-[var(--gray-800)]">
                {topAlt.drug_name} | <TierBadge tier={covAlt.tierLevel} /> |{' '}
                {covAlt.estimatedMonthlyCost != null
                  ? `$${covAlt.estimatedMonthlyCost}/mo`
                  : '—'}
                {savingsEntry && (
                  <span
                    className={`ml-2 text-sm font-bold ${
                      savingsEntry.monthlySavings >= 0
                        ? 'text-[var(--savings-green)]'
                        : 'text-[var(--cost-increase-red)]'
                    }`}
                  >
                    {savingsEntry.monthlySavings >= 0
                      ? `Save $${savingsEntry.monthlySavings}/mo`
                      : `+$${Math.abs(savingsEntry.monthlySavings)}/mo`}
                  </span>
                )}
                {!covAlt.covered && (
                  <span className="ml-2 rounded bg-[var(--critical-red-bg)] px-2 text-xs font-bold text-[var(--cost-increase-red)]">
                    Not Covered
                  </span>
                )}
              </p>
            ) : (
              <p className="text-sm text-[var(--gray-500)]">—</p>
            )}
          </div>
        </section>
      )}
    </article>
  )
}
