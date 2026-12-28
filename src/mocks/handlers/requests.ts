import { http, HttpResponse } from 'msw'
import type { DesignRequest, DesignRequestDetail, MyRequest } from '../../api/types'
import { processesOrders } from '../../features/auth/sampleAccounts'
import { signedInUser } from '../../features/auth/signedInUser'
import { dealershipOf } from '../data/dealerships'
import {
  changeDesignRequest,
  designRequests,
  findDesignRequest,
  type KeptRequest,
} from '../data/designRequests'
import { every } from '../data/everyDealer'
import { addActivity, author, findAccount, findSite } from './dealer'

const answer = (status: number) => new HttpResponse(null, { status })
const forOffice = () => processesOrders(signedInUser().role)
const now = () => new Date().toISOString()

/** One thing the office does with a request. Answers 409 when it isn't in one of the statuses. */
const action = (
  path: string,
  from: DesignRequest['status'][],
  change: (kept: KeptRequest) => { to: Partial<DesignRequest>; activity: string },
) =>
  http.post(`/api/design-requests/:requestNumber/${path}`, ({ params }) => {
    if (!forOffice()) return answer(403)
    const kept = findDesignRequest(params.requestNumber)
    if (!kept) return answer(404)
    if (!from.includes(kept.request.status)) return answer(409)
    const { to, activity } = change(kept)
    changeDesignRequest(kept, to, activity, author())
    const site = findSite(kept.form.siteNumber)
    const account = site && findAccount(site.accountNumber)
    if (account) addActivity(account, `${activity} for site ${site.siteNumber}`)
    return answer(204)
  })

/** The office's side of the dealers' design requests. Changes last until the page reloads. */
export const requestHandlers = [
  http.get('/api/design-requests', () =>
    forOffice() ? HttpResponse.json(designRequests().map((r) => r.request)) : answer(403),
  ),
  // A dealer's own: findSite only knows the sites the person signed in may see.
  http.get('/api/my-requests', () =>
    HttpResponse.json(
      designRequests().flatMap(({ request, form }) => {
        const site = findSite(form.siteNumber)
        const account = site && findAccount(site.accountNumber)
        if (!site || !account) return []
        return [
          {
            ...request,
            siteNumber: site.siteNumber,
            accountNumber: account.accountNumber,
            customer: account.name,
            address: site.address,
          } satisfies MyRequest,
        ]
      }),
    ),
  ),
  // The office sees any request, and a dealer their own (others' sites aren't found: 404).
  http.get('/api/design-requests/:requestNumber', ({ params }) => {
    const kept = findDesignRequest(params.requestNumber)
    const site = kept && findSite(kept.form.siteNumber)
    const account = site && findAccount(site.accountNumber)
    if (!kept || !account) return answer(404)
    const { company, drm } = dealershipOf(account.accountNumber)
    const rep = every.users.find((u) => u.name === kept.request.accountRep)
    return HttpResponse.json({
      ...kept,
      site,
      account,
      dealer: company,
      drm,
      rep: rep ? { email: rep.email, phone: rep.phone } : null,
    } satisfies DesignRequestDetail)
  }),
  action('start', ['New'], () => ({
    to: { status: 'In Progress', startedOn: now(), designer: author() },
    activity: 'Design started',
  })),
  // Taking one that is already yours gives it up, as on live.
  action('assign', ['In Progress'], ({ request }) =>
    request.designer === author()
      ? { to: { designer: null }, activity: 'Design request unassigned' }
      : { to: { designer: author() }, activity: `Design request assigned to ${author()}` },
  ),
  action('cancel', ['New', 'In Progress'], () => ({
    to: { status: 'Canceled', completedOn: now() },
    activity: 'Design request canceled',
  })),
]
