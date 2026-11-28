import { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { getConnector } from '@starling/connectors'
import type { Platform } from '@starling/shared'
import { getAccount, saveCredentials, loadCredentials } from '../accounts'

const oauth: FastifyPluginAsync = async (app: FastifyInstance) => {
  // NOTE: No bearer auth on this plugin — it must be a public URL reachable by
  // the OAuth provider's redirect.

  // GET /oauth/callback
  app.get('/oauth/callback', async (request, reply) => {
    const { code, state } = request.query as {
      code?: string
      state?: string
    }

    if (!code || !state) {
      return reply
        .code(400)
        .send({ error: 'Missing code or state query parameters' })
    }

    // State encodes { accountId, platform } as base64 JSON
    let accountId: string
    let platform: string
    try {
      const decoded = JSON.parse(Buffer.from(state, 'base64').toString('utf8'))
      accountId = decoded.accountId
      platform = decoded.platform
      if (!accountId || !platform) throw new Error('invalid fields')
    } catch {
      return reply.code(400).send({ error: 'Invalid state parameter' })
    }

    const account = getAccount(accountId)
    if (!account) {
      return reply.code(404).send({ error: 'Account not found' })
    }

    const connector = getConnector(platform as Platform)
    const creds = loadCredentials(accountId)
    if (!creds) return reply.code(400).send({ error: 'No credentials configured for this account' })

    const redirectUri = `${request.protocol}://${request.hostname}/oauth/callback`
    const tokens = await connector.handleCallback(creds.cfg, code, redirectUri)
    saveCredentials(accountId, creds.cfg, tokens)

    return reply
      .code(200)
      .header('Content-Type', 'text/html; charset=utf-8')
      .send(
        `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Connected</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      background: #f5f5f5;
      color: #111;
    }
    .card {
      background: #fff;
      border-radius: 12px;
      padding: 2.5rem 3rem;
      box-shadow: 0 4px 24px rgba(0,0,0,.08);
      text-align: center;
      max-width: 380px;
    }
    h1 { font-size: 1.4rem; margin: 0 0 .5rem; }
    p  { margin: 0; color: #555; font-size: .95rem; }
  </style>
</head>
<body>
  <div class="card">
    <h1>You&rsquo;re connected!</h1>
    <p>You can close this tab.</p>
  </div>
</body>
</html>`,
      )
  })
}

export default oauth
