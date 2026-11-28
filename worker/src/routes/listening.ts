import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { nanoid } from 'nanoid'
import { getDb } from '../db'

const listening: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.addHook('onRequest', async (request, reply) => {
    const auth = request.headers['authorization'] ?? ''
    if (auth !== `Bearer ${process.env.API_KEY}`) {
      reply.code(401).send({ error: 'Unauthorized' })
    }
  })

  // GET /listening/queries
  app.get('/listening/queries', async (_request, reply) => {
    const db = getDb()
    const queries = db
      .prepare('SELECT * FROM listening_queries ORDER BY created_at DESC')
      .all()
    return reply.send(queries)
  })

  // POST /listening/queries
  app.post('/listening/queries', async (request, reply) => {
    const { query, platforms } = request.body as {
      query: string
      platforms: string[]
    }

    const db = getDb()
    const id = nanoid()
    const now = Math.floor(Date.now() / 1000)

    db.prepare(
      `INSERT INTO listening_queries (id, query, platforms, created_at)
       VALUES (?, ?, ?, ?)`,
    ).run(id, query, JSON.stringify(platforms), now)

    const inserted = db
      .prepare('SELECT * FROM listening_queries WHERE id = ?')
      .get(id)
    return reply.code(201).send(inserted)
  })

  // DELETE /listening/queries/:id
  app.delete('/listening/queries/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const db = getDb()
    db.prepare('DELETE FROM listening_queries WHERE id = ?').run(id)
    return reply.code(204).send()
  })

  // GET /listening/hits
  app.get('/listening/hits', async (request, reply) => {
    const { queryId, actioned, limit } = request.query as {
      queryId?: string
      actioned?: string
      limit?: string
    }

    const db = getDb()
    const conditions: string[] = []
    const params: unknown[] = []

    if (queryId) {
      conditions.push('query_id = ?')
      params.push(queryId)
    }
    if (actioned !== undefined) {
      conditions.push('actioned = ?')
      params.push(actioned === 'true' ? 1 : 0)
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const limitClause = limit ? `LIMIT ?` : 'LIMIT 100'
    if (limit) params.push(parseInt(limit, 10))

    const hits = db
      .prepare(
        `SELECT * FROM listening_hits ${where} ORDER BY created_at DESC ${limitClause}`,
      )
      .all(...params)

    return reply.send(hits)
  })

  // POST /listening/hits/:id/action
  app.post('/listening/hits/:id/action', async (request, reply) => {
    const { id } = request.params as { id: string }
    const db = getDb()

    const hit = db.prepare('SELECT * FROM listening_hits WHERE id = ?').get(id)
    if (!hit) {
      return reply.code(404).send({ error: 'Hit not found' })
    }

    db.prepare('UPDATE listening_hits SET actioned = 1 WHERE id = ?').run(id)

    return reply.send({ ok: true })
  })
}

export default listening
