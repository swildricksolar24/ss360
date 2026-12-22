import { http, HttpResponse } from 'msw'
import { sampleResetToken } from '../data/auth'

/** Password reset and register. The prototype sends no email and stores nothing. */
export const authHandlers = [
  http.post('/api/auth/register', () => new HttpResponse(null, { status: 204 })),
  http.post('/api/auth/forgot-password', () => new HttpResponse(null, { status: 204 })),
  http.post('/api/auth/reset-password', async ({ request }) => {
    const { token } = (await request.json()) as { token: string }
    return new HttpResponse(null, { status: token === sampleResetToken ? 204 : 410 })
  }),
]
