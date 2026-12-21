import { http, HttpResponse } from 'msw'
import { designRequests } from '../data/designRequests'

export const requestHandlers = [http.get('/api/design-requests', () => HttpResponse.json(designRequests))]
