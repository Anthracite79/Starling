<p align="center"><img src="brand/icon.png" width="128" alt="Starling icon"></p>

<h1 align="center">Starling</h1>
<p align="center"><b>A pay-nothing social media manager that you host yourself.</b></p>
<p align="center">Free · Open source (MIT) · macOS + Docker</p>

<p align="center"><img src="brand/screenshot.png" width="760" alt="Screenshot"></p>

Starling is a social media manager in two halves: a polished macOS app where you write, schedule and read, and a tiny worker you run on any cheap server or home box. The worker holds your tokens and publishes on time, even when your laptop is shut.

## Who it's for

- **Indie businesses and creators** who want Buffer- or Hootsuite-style scheduling without the subscription.
- **Self-hosters** who already run a VPS, a NAS or a Raspberry Pi.
- **Privacy-minded teams** that want their access tokens on hardware they control.

## What it does

- **Publishing** to X, Bluesky, Mastodon, Threads, LinkedIn, Facebook and Instagram from one composer.
- **Calendar and queue**, with posts sent by the worker at the scheduled minute.
- **Unified inbox** for replies and mentions across accounts.
- **Listening**: keywords and mentions you want to keep an eye on.
- **Analytics** on what worked, pulled from each platform's API.
- **Bring your own API keys**, encrypted at rest on your worker.

## Why it's free

Social tools charge monthly because they run servers for you. Starling flips that around: the server is yours. A worker costs a few pounds a month on any VPS, or nothing on a box you already own. With nothing here to host, there is nothing to bill. Pay once for hosting, or not at all, and own the whole stack.

## Run

```bash
pnpm install
pnpm dev:worker
pnpm dev:app
pnpm build:app
```

**Worker in production:**
1. Put your domain in `worker/Caddyfile`.
2. Copy `worker/.env.example` to `worker/.env` and fill it in.
3. Run `docker compose up -d` in `worker/`. Caddy gets HTTPS certificates automatically.

## Licence

MIT. Use it, change it, sell it, ship it. See [LICENSE](LICENSE).
