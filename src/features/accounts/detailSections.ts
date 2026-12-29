import type { ProjectDetails, Site } from '../../api/types'

/** The cards on the Details tab, in order. Each can be edited on its own (&edit=<id>). */
export const detailSections = [
  { id: 'address', title: 'Site Address' },
  { id: 'utility', title: 'Utility' },
  { id: 'service', title: 'MSP + Install Type' },
  { id: 'hoa', title: 'HOA Details' },
  { id: 'installationAgreement', title: 'Installation Agreement' },
  { id: 'utilityPacket', title: 'Utility Packet Agreement' },
] as const
export type DetailSectionId = (typeof detailSections)[number]['id']

export const isDetailSection = (id: string | null | undefined): id is DetailSectionId =>
  detailSections.some((s) => s.id === id)

/** The card's id on the page, which the account menu scrolls to and follows. */
export const detailSectionAnchor = (id: DetailSectionId) => `details-${id}`

export type SectionFill = 'empty' | 'partial' | 'full'

const given = (value: unknown) => value !== '' && value !== null && value !== undefined

/**
 * What a card asks for, answered or not. Site Name and Unit # are left out: many sites have neither.
 * The Auto Send box always has an answer, so an agreement counts only its signee.
 */
function answers(id: DetailSectionId, d: ProjectDetails, site: Site): unknown[] {
  switch (id) {
    case 'address':
      return [
        ...(site.type === 'Commercial' ? [d.companyName] : []),
        d.address,
        d.city,
        d.state,
        d.zip,
        d.county,
        d.ahj,
      ]
    case 'utility': {
      const byMonth = d.usagePeriod === 'Detail'
      const bill = byMonth ? d.monthlyUsage.some((m) => given(m.bill)) || null : d.energyBill
      const usage = byMonth
        ? d.monthlyUsage.some((m) => given(m.onPeak) || given(m.offPeak) || given(m.standard)) || null
        : d.usageKwh
      return [
        d.utility,
        d.ratePlan,
        d.utilityAccount,
        d.meterNumber,
        bill,
        usage,
        d.desiredOffset,
        d.demandKw,
      ]
    }
    case 'service':
      return [
        d.mainService.serviceRating,
        d.mainService.mainBreaker,
        d.mainService.busbarRating,
        d.installType,
      ]
    case 'hoa':
      return [d.hasHoa, ...(d.hasHoa ? [d.hoaCommunity] : [])]
    case 'installationAgreement':
      return [d.installationAgreement.signeeEmail]
    case 'utilityPacket':
      return [d.utilityPacket.signeeEmail]
  }
}

/** How much of a card is filled in. */
export function sectionFill(id: DetailSectionId, d: ProjectDetails, site: Site) {
  const all = answers(id, d, site)
  const filled = all.filter(given).length
  const fill: SectionFill = filled === 0 ? 'empty' : filled === all.length ? 'full' : 'partial'
  return { filled, total: all.length, fill }
}

/** How filled in a part is, in words, for a screen reader. */
export const fillText = (fill: SectionFill, note?: string) =>
  fill === 'full' ? 'complete' : fill === 'empty' ? 'not started' : `partly filled${note ? `, ${note}` : ''}`
