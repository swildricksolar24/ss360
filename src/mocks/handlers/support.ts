import { http, HttpResponse } from 'msw'
import { supportContacts } from '../data/support'

const done = () => new HttpResponse(null, { status: 204 })

/** The Support panel (see src/api/support.ts). Nothing is really sent. */
export const supportHandlers = [
  http.get('/api/support/contacts', () => HttpResponse.json(supportContacts)),
  http.post('/api/support/chat-app-link', done),
  http.post('/api/support/remote-support', done),
  http.post('/api/support/issues', done),
]
