import type { MainService } from '../../api/types'
import { SelectField } from '../../components/form'
import { breakersFor, busbarsFor, serviceRatings, serviceWithRating } from './mainService'

const amps = (ratings: number[]) => ratings.map((r) => ({ value: String(r), label: `${r} AMP` }))

export interface MainServiceFieldsProps {
  value: MainService
  onChange: (value: MainService) => void
  /** Marks the breaker and busbar as required too, as the design request does. */
  allRequired?: boolean
}

/**
 * A main service panel's (MSP's) three ratings, for a <FieldGrid>. Picking the MSP rating picks the
 * other two to match.
 */
export function MainServiceFields({ value, onChange, allRequired = false }: MainServiceFieldsProps) {
  return (
    <>
      <SelectField
        label="Main Service Panel (MSP Rating)"
        required
        options={amps(serviceRatings)}
        value={String(value.serviceRating)}
        onChange={(rating) => onChange(serviceWithRating(Number(rating)))}
      />
      <SelectField
        label="Main Breaker"
        required={allRequired}
        options={amps(breakersFor(value.serviceRating))}
        value={String(value.mainBreaker)}
        onChange={(rating) => onChange({ ...value, mainBreaker: Number(rating) })}
      />
      <SelectField
        label="Busbar Rating"
        required={allRequired}
        options={amps(busbarsFor(value.serviceRating))}
        value={String(value.busbarRating)}
        onChange={(rating) => onChange({ ...value, busbarRating: Number(rating) })}
      />
    </>
  )
}
