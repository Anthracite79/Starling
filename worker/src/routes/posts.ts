import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { nanoid } from 'nanoid'
import { getDb } from '../db'

const posts: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.addHook('onRequest', async (request, reply) => {
    const auth = request.headers['authorization'] ?? ''
    if (auth !== `Bearer ${process.env.API_KEY}`) {
      reply.code(401).send({ error: 'Unauthorized' })
    }
  })

  // GET /posts
  app.get('/posts', async (request, reply) => {
    const { status, workspaceId } = request.query as {
      status?: string
      workspaceId?: string
    }

    const db = getDb()

    const conditions: string[] = []
    const params: unknown[] = []

    if (status) {
      conditions.push('p.status = ?')
      params.push(status)
    }
    if (workspaceId) {
      conditions.push('p.workspace_id = ?')
      params.push(workspaceId)
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

    const rows = db
      .prepare(
        `
        SELECT
          p.id, p.content, p.status, p.scheduled_at, p.workspace_id, p.created_at,
          pt.id       AS target_id,
          pt.account_id,
          pt.platform_post_id,
          pt.status   AS target_status,
          pt.published_at,
          pt.error
        FROM posts p
        LEFT JOIN post_targets pt ON pt.post_id = p.id
        ${where}
        ORDER BY p.created_at DESC
      `,
      )
      .all(...params) as Record<string, unknown>[]

    // Group targets under each post
    const postMap = new Map<string, Record<string, unknown>>()
    for (const row of rows) {
      const postId = row.id as string
      if (!postMap.has(postId)) {
        postMap.set(postId, {
          id: row.id,
          content: row.content,
          status: row.status,
          scheduledAt: row.scheduled_at,
          workspaceId: row.workspace_id,
          createdAt: row.created_at,
          targets: [],
        })
      }
      if (row.target_id) {
        ;(postMap.get(postId)!.targets as unknown[]).push({
          id: row.target_id,
          accountId: row.account_id,
          platformPostId: row.platform_post_id,
          status: row.target_status,
          publishedAt: row.published_at,
          error: row.error,
        })
      }
    }

    return reply.send(Array.from(postMap.values()))
  })

  // POST /posts
  app.post('/posts', async (request, reply) => {
    const { content, scheduledAt, accountIds } = request.body as {
      content: string
      scheduledAt?: number | null
      accountIds: string[]
    }

    const db = getDb()
    const id = nanoid()
    const now = Math.floor(Date.now() / 1000)
    // If no scheduledAt, publish now: set run_at = now
    const runAt = scheduledAt ?? now
    const status = 'scheduled'

    db.prepare(
      `INSERT INTO posts (id, content, status, scheduled_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(id, content, status, scheduledAt ?? null, now)

    const insertTarget = db.prepare(
      `INSERT INTO post_targets (id, post_id, account_id, status)
       VALUES (?, ?, ?, 'pending')`,
    )

    const insertMany = db.transaction((ids: string[]) => {
      for (const accountId of ids) {
        insertTarget.run(nanoid(), id, accountId)
      }
    })
    insertMany(accountIds)

    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(id)
    const targets = db
      .prepare('SELECT * FROM post_targets WHERE post_id = ?')
      .all(id)

    return reply.code(201).send({ ...(post as object), targets })
  })

  // PATCH /posts/:id
  app.patch('/posts/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = request.body as {
      content?: string
      scheduledAt?: number | null
      status?: string
    }

    const db = getDb()
    const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id)
    if (!existing) {
      return reply.code(404).send({ error: 'Post not found' })
    }

    const sets: string[] = []
    const params: unknown[] = []

    if (body.content !== undefined) {
      sets.push('content = ?')
      params.push(body.content)
    }
    if (body.scheduledAt !== undefined) {
      sets.push('scheduled_at = ?')
      params.push(body.scheduledAt)
    }
    if (body.status !== undefined) {
      sets.push('status = ?')
      params.push(body.status)
    }

    if (sets.length === 0) {
      return reply.send(existing)
    }

    params.push(id)
    db.prepare(`UPDATE posts SET ${sets.join(', ')} WHERE id = ?`).run(
      ...params,
    )

    const updated = db.prepare('SELECT * FROM posts WHERE id = ?').get(id)
    return reply.send(updated)
  })

  // DELETE /posts/:id
  app.delete('/posts/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const db = getDb()
    db.prepare('DELETE FROM posts WHERE id = ?').run(id)
    return reply.code(204).send()
  })
}

export default posts
