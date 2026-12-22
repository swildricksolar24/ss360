import type { MainService } from '../../api/types'

/**
 * The breakers and busbars the live portal offers for each service rating, in amps. Picking a
 * rating also picks the matching breaker and busbar.
 */
const byRating: Record<number, { breakers: number[]; busbars: number[] }> = {
  100: { breakers: [100], busbars: [100, 125] },
  125: { breakers: [125], busbars: [125] },
  150: { breakers: [150], busbars: [150, 200] },
  200: { breakers: [200], busbars: [200, 225] },
  400: { breakers: [200, 400], busbars: [400] },
  600: { breakers: [125, 150, 175, 200, 600], busbars: [600] },
  800: { breakers: [200, 800], busbars: [800] },
}

export const serviceRatings = Object.keys(byRating).map(Number)
export const breakersFor = (rating: number) => byRating[rating]?.breakers ?? [rating]
export const busbarsFor = (rating: number) => byRating[rating]?.busbars ?? [rating]

export const serviceWithRating = (serviceRating: number): MainService => ({
  serviceRating,
  mainBreaker: serviceRating,
  busbarRating: serviceRating,
})
