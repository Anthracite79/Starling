import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { getConnector } from '@starling/connectors'
import type { Platform } from '@starling/shared'
import { getDb } from '../db'
import { ensureFreshTokens, getAccount } from '../accounts'

const inbox: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.addHook('onRequest', async (request, reply) => {
    const auth = request.headers['authorization'] ?? ''
    if (auth !== `Bearer ${process.env.API_KEY}`) {
      reply.code(401).send({ error: 'Unauthorized' })
    }
  })

  // GET /inbox
  app.get('/inbox', async (request, reply) => {
    const { unread, platform, limit } = request.query as {
      unread?: string
      platform?: string
      limit?: string
    }

    const db = getDb()
    const conditions: string[] = []
    const params: unknown[] = []

    if (unread === 'true') {
      conditions.push('read_at IS NULL')
    }
    if (platform) {
      conditions.push('platform = ?')
      params.push(platform)
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const limitClause = limit ? `LIMIT ?` : 'LIMIT 100'
    if (limit) params.push(parseInt(limit, 10))

    const items = db
      .prepare(
        `SELECT * FROM inbox_items ${where} ORDER BY created_at DESC ${limitClause}`,
      )
      .all(...params)

    return reply.send(items)
  })

  // POST /inbox/:id/read
  app.post('/inbox/:id/read', async (request, reply) => {
    const { id } = request.params as { id: string }
    const db = getDb()

    const item = db.prepare('SELECT * FROM inbox_items WHERE id = ?').get(id)
    if (!item) {
      return reply.code(404).send({ error: 'Inbox item not found' })
    }

    db.prepare(
      `UPDATE inbox_items SET read_at = unixepoch() WHERE id = ?`,
    ).run(id)

    return reply.send({ ok: true })
  })

  // POST /inbox/:id/reply
  app.post('/inbox/:id/reply', async (request, reply) => {
    const { id } = request.params as { id: string }
    const { text } = request.body as { text: string }

    const db = getDb()
    const item = db
      .prepare('SELECT * FROM inbox_items WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined

    if (!item) {
      return reply.code(404).send({ error: 'Inbox item not found' })
    }

    const account = await ensureFreshTokens(item.account_id as string)
    if (!account) {
      return reply.code(404).send({ error: 'Account not found' })
    }

    const accountRow = getAccount(item.account_id as string)
    if (!accountRow) return reply.code(404).send({ error: 'Account not found' })
    const connector = getConnector(accountRow.platform as Platform)
    await connector.publish(account.cfg, account.tokens, {
      text,
      replyTo: item.platform_item_id as string,
    })

    db.prepare(
      `UPDATE inbox_items SET replied_at = unixepoch() WHERE id = ?`,
    ).run(id)

    return reply.send({ ok: true })
  })
}

export default inbox
