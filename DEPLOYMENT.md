# Deploying TxRadar

TxRadar is a single Node.js server. It has **no database**, so there is nothing to
migrate or back up: all data is fetched live and cached in memory.

## Before you expose it

TxRadar has **no login**. Anyone who can reach it can use your API keys' quota (never
see the keys themselves). The built-in rate limit slows abuse but is not access
control. For a private instance, put it behind your proxy's authentication or a VPN.

Also check that your plan with each data provider (Etherscan, TronGrid, CoinGecko,
Esplora) allows the use you intend; free tiers have their own terms.

## Configuration

Set these as environment variables on the host (see `.env.example`). Never bake them
into an image or commit them.

| Variable                | Required | Default          | Purpose                                     |
| ----------------------- | -------- | ---------------- | ------------------------------------------- |
| `ETHERSCAN_API_KEY`     | Yes      |                  | Ethereum history                            |
| `TRONGRID_API_KEY`      | No       |                  | Higher Tron limits                          |
| `COINGECKO_API_KEY`     | No       |                  | Higher price limits (recommended if public) |
| `ESPLORA_BASE_URL`      | No       | blockstream.info | Bitcoin data source                         |
| `RATE_LIMIT_PER_MINUTE` | No       | 240              | API requests per client; 0 disables         |
| `TRUST_PROXY_HOPS`      | No       | 0                | Reverse proxies in front of the app         |

Set `TRUST_PROXY_HOPS` correctly (usually `1` behind one proxy or a hosting platform's
load balancer). At `0` every visitor shares one rate-limit budget; set too high, a
client can spoof its address and dodge the limit.

## Option A: Docker (recommended)

```bash
cp .env.example .env.local   # fill in your key
docker compose up -d --build
```

The app listens on `127.0.0.1:3000` only. The container runs as a non-root user with a
read-only filesystem and no Linux capabilities, and has a health check.

To serve it publicly, put a TLS reverse proxy in front and set `TRUST_PROXY_HOPS=1`.
With [Caddy](https://caddyserver.com), the whole config is:

```
txradar.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

## Option B: Plain Node.js

Needs Node.js 22.12 or newer.

```bash
npm ci
npm run build
npm start        # PORT=3000 by default
```

Run it under a process manager (systemd, pm2, or your platform's equivalent) so it
restarts after a crash or reboot.

## Option C: A managed platform

Any host that runs a Next.js server or a Dockerfile works. Add the environment
variables in its dashboard and set `TRUST_PROXY_HOPS=1`. Serverless platforms start
many short-lived instances, so the in-memory cache and rate limit apply per instance
and are much less effective there; a single long-running server suits this app best.

## Operating it

- **Health:** `GET /api/health` returns `200` and which providers are configured. It is
  never rate limited.
- **Logs:** one JSON object per line. Watch for `upstream.error` (a provider is failing
  or throttling) and `request.error` (a bug).
- **Scaling:** run one instance. More than one needs a shared cache and a rate limit at
  the load balancer.
- **Updating:** pull, then `docker compose up -d --build`. To roll back, check out the
  previous tag and run the same command.
