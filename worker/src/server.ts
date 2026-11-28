import Fastify from 'fastify'
import cors from '@fastify/cors'
import accountsRoutes from './routes/accounts'
import postsRoutes from './routes/posts'
import inboxRoutes from './routes/inbox'
import analyticsRoutes from './routes/analytics'
import listeningRoutes from './routes/listening'
import oauthRoutes from './routes/oauth'

export async function buildServer() {
  const app = Fastify({ logger: { level: 'info' } })

  await app.register(cors, { origin: true })

  await app.register(accountsRoutes, { prefix: '/api' })
  await app.register(postsRoutes, { prefix: '/api' })
  await app.register(inboxRoutes, { prefix: '/api' })
  await app.register(analyticsRoutes, { prefix: '/api' })
  await app.register(listeningRoutes, { prefix: '/api' })
  await app.register(oauthRoutes)   // /oauth/callback — no prefix, intentionally public

  app.get('/api/status', async () => ({
    version: '0.1.0',
    ok: true,
    uptime: Math.floor(process.uptime()),
  }))

  return app
}
