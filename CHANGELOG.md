# Changelog

## 1.1.0

Production and deployment readiness.

### Added

- Docker image and `compose.yaml` (non-root, read-only, health check), and a
  [deployment guide](DEPLOYMENT.md).
- Per-client API rate limiting (`RATE_LIMIT_PER_MINUTE`, `TRUST_PROXY_HOPS`).
- Structured JSON logs and configuration validation at startup.
- A notice with a retry button when an explorer fails to return token or internal
  transfers.
- A full-stack end-to-end test that runs the real API routes against a fake explorer.
- HSTS header, a fallback error page and `robots.txt`.

### Fixed

- Missing token or internal history was silently cached as complete for 5 minutes, and
  on Tron could not be retried.
- Keyless Tron lookups could lose their token history to an immediate rate limit.
- A malformed `%` escape in a URL returned a server error.
- The health check echoed a custom Esplora URL.
- The "too many requests" message blamed the explorer when this server was throttling.
- A truncated date range in the summary cards.

### Changed

- All dependencies updated; `npm audit` reports no known vulnerabilities.
- The response cache is bounded by the number of rows it holds.
- API responses are compressed by Next.js itself (manual gzip removed, as it would
  now compress twice).
- Summary cards use two columns on phones.
