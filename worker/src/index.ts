import 'dotenv/config'
import { buildServer } from './server'
import { getDb } from './db'
import { startScheduler } from './scheduler'
import { startEngagementPoller, startInboxPoller, startListeningPoller } from './poller'
import crypto from 'crypto'

async function main() {
  // Ensure required env vars exist; generate defaults on first run
  if (!process.env.WORKER_SECRET) {
    const secret = crypto.randomBytes(32).toString('hex')
    console.log(`\n⚠️  Set this in your .env file:\nWORKER_SECRET=${secret}\n`)
    process.env.WORKER_SECRET = secret
  }
  if (!process.env.API_KEY) {
    const key = crypto.randomBytes(24).toString('hex')
    console.log(`\n🔑 Your API key (paste this into the desktop app):\nAPI_KEY=${key}\n`)
    process.env.API_KEY = key
  }

  // Init DB
  getDb()

  // Start background jobs
  startScheduler()
  startEngagementPoller()
  startInboxPoller()
  startListeningPoller()

  // Start HTTP server
  const app = await buildServer()
  const port = Number(process.env.PORT ?? 3377)
  const host = process.env.HOST ?? '0.0.0.0'

  await app.listen({ port, host })
  console.log(`\n🦔 STARLING Worker running on http://${host}:${port}`)
  console.log(`   Pair the desktop app with: http://YOUR_DOMAIN:${port} + the API_KEY above\n`)
}

main().catch(err => {
  console.error('Worker failed to start:', err)
  process.exit(1)
})
