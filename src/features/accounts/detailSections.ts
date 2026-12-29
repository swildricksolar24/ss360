import type { ProjectDetails, Site } from '../../api/types'

/** The Details cards at the top of the account page, in order. The account menu uses the same names. */
export const detailSections = [
  { id: 'address', title: 'Address' },
  { id: 'utility', title: 'Utility' },
  { id: 'service', title: 'Main Service' },
  { id: 'installationAgreement', title: 'Install Agreement' },
  { id: 'utilityPacket', title: 'Utility Packet' },
] as const
export type DetailSectionId = (typeof detailSections)[number]['id']

export const isDetailSection = (id: string | null | undefined): id is DetailSectionId =>
  detailSections.some((s) => s.id === id)

/** The card's id on the page, which the account menu scrolls to and follows. */
export const detailSectionAnchor = (id: DetailSectionId) => `details-${id}`

export type SectionFill = 'empty' | 'partial' | 'full'

const given = (value: unknown) => value !== '' && value !== null && value !== undefined

/**
 * What a card requires, answered or not: the fields marked with a star on the card. A card with all of
 * them is complete, whatever else is left empty. The agreements need one signee.
 */
function answers(id: DetailSectionId, d: ProjectDetails, site: Site): unknown[] {
  switch (id) {
    case 'address':
      return [
        ...(site.type === 'Commercial' ? [d.companyName] : []),
        d.address,
        d.city,
        d.state,
        /^\d{5}$/.test(d.zip) ? d.zip : null,
      ]
    case 'utility':
      return [d.utility, d.ratePlan]
    case 'service':
      return [d.mainService.serviceRating]
    case 'installationAgreement':
      return [d.installationAgreement.signeeEmails[0]]
    case 'utilityPacket':
      return [d.utilityPacket.signeeEmails[0]]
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
