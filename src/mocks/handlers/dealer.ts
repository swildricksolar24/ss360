import { http, HttpResponse } from 'msw'
import {
  accountDetail,
  accounts,
  dashboard,
  orders,
  proposals,
  resources,
  sales,
  salesReport,
  sites,
  users,
} from '../data/dealer'

/** Read-only endpoints for the Dealer view, one per page (see src/api/<section>.ts). */
export const dealerHandlers = [
  http.get('/api/dashboard', () => HttpResponse.json(dashboard)),
  http.get('/api/accounts', () => HttpResponse.json(accounts)),
  http.get('/api/accounts/:accountNumber', ({ params }) => {
    const detail = accountDetail(String(params.accountNumber))
    return detail ? HttpResponse.json(detail) : new HttpResponse(null, { status: 404 })
  }),
  http.get('/api/sites', () => HttpResponse.json(sites)),
  http.get('/api/proposals', () => HttpResponse.json(proposals)),
  http.get('/api/orders', () => HttpResponse.json(orders)),
  http.get('/api/sales', () => HttpResponse.json(sales)),
  http.get('/api/reports/sales', () => HttpResponse.json(salesReport)),
  http.get('/api/resources', () => HttpResponse.json(resources)),
  http.get('/api/users', () => HttpResponse.json(users)),
]
