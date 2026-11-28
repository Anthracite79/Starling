import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { getConnector } from '@starling/connectors'
import type { Platform } from '@starling/shared'
import {
  listAccounts,
  getAccount,
  upsertAccount,
  deleteAccount,
  saveCredentials,
  loadCredentials,
} from '../accounts'

const accounts: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.addHook('onRequest', async (request, reply) => {
    const auth = request.headers['authorization'] ?? ''
    if (auth !== `Bearer ${process.env.API_KEY}`) {
      reply.code(401).send({ error: 'Unauthorized' })
    }
  })

  app.get('/accounts', async (_request, reply) => {
    return reply.send(listAccounts())
  })

  app.post('/accounts', async (request, reply) => {
    const { platform, cfg, tokens } = request.body as {
      platform: string
      cfg: Record<string, string>
      tokens: Record<string, string>
    }
    const account = await upsertAccount(platform as Platform, cfg, tokens)
    return reply.code(201).send(account)
  })

  app.delete('/accounts/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    deleteAccount(id)
    return reply.code(204).send()
  })

  // Get OAuth authorization URL for an existing account stub
  app.get('/accounts/:id/auth-url', async (request, reply) => {
    const { id } = request.params as { id: string }
    const { redirectUri, state } = request.query as { redirectUri: string; state?: string }

    const account = getAccount(id)
    if (!account) return reply.code(404).send({ error: 'Account not found' })

    const creds = loadCredentials(id)
    if (!creds) return reply.code(400).send({ error: 'No credentials configured for this account' })

    const connector = getConnector(account.platform)
    const url = connector.getAuthUrl(creds.cfg, redirectUri, state ?? '')
    return reply.send({ url })
  })

  // Exchange OAuth code for tokens
  app.post('/accounts/:id/callback', async (request, reply) => {
    const { id } = request.params as { id: string }
    const { code, redirectUri } = request.body as { code: string; redirectUri: string }

    const account = getAccount(id)
    if (!account) return reply.code(404).send({ error: 'Account not found' })

    const creds = loadCredentials(id)
    if (!creds) return reply.code(400).send({ error: 'No credentials configured' })

    const connector = getConnector(account.platform)
    const tokens = await connector.handleCallback(creds.cfg, code, redirectUri)
    saveCredentials(id, creds.cfg, tokens)
    return reply.send(getAccount(id))
  })
}

export default accounts
