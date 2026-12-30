import type { DealerInfo, ProjectDetails, ProposalCatalog, Site } from '../../api/types'
import type { SystemSettingsAnswer } from '../../api/settings'
import { formatNumber } from '../../lib/format'
import { maxBackfeed, powerOutput } from './backfeed'
import { pickedItems, type ProposalForm } from './newProposal'
import { inverterFor, inverterSize, proposalTotals, recommendedPanels } from './proposalTotals'

/** What a proposal is filled in from: the equipment on offer, the dealer's settings and the site. */
export interface ProposalSetup {
  catalog: ProposalCatalog
  system: SystemSettingsAnswer
  dealer: DealerInfo
  details: ProjectDetails
}

export const defaultsFor = (site: Site, { system }: ProposalSetup) =>
  system.saved.own[site.type === 'Commercial' ? 'commercial' : 'residential']

/** What follows from the form as it is right now: its totals, the inverter in use and a size to aim for. */
export function proposalFigures(form: ProposalForm, { catalog, system, details }: ProposalSetup, site: Site) {
  const totals = proposalTotals(form, catalog)
  const wantedOffset = details.desiredOffset ?? 100
  const panels = recommendedPanels(form, catalog, site.usageKwh, wantedOffset)
  const panelKw = (panels ?? 0) * ((catalog.panelWatts[form.panelModel] ?? 0) / 1000)
  const inverter = inverterFor(form, system.choices.inverters[form.inverterMaker] ?? [], catalog, totals.kw)
  const work = pickedItems(catalog.mainService, form.mainService)
    .filter(({ qty }) => qty > 0)
    .map(({ item }) => item)
  const panel = form.mainServicePanel ?? site.mainService
  return {
    totals,
    inverter,
    /** Whether the main panel can take the system. */
    backfeed: {
      panel,
      work,
      output: powerOutput(inverterSize(inverter, catalog, totals.kw)),
      max: maxBackfeed(panel, work),
    },
    recommendation: panels
      ? `About ${panels} panels (${formatNumber(panelKw)} kW) would cover ${wantedOffset}% of this site's yearly usage.`
      : undefined,
  }
}
