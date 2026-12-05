# DataShadow Web

Browser-first Zero-Trust Personal Data Architecture (`SNH-WD-03`). Sensitive data is classified, computed, and bucketed in the browser before any network request, verified by both an outbound client firewall and an inbound zero-PII Express firewall, and reconstructed locally in browser memory.

## Workspaces
- `shared/` — Pure JS zero-trust classifier, execution planner, minimizer/firewall, policy evaluator, reconstructor, and domain-agnostic playground.
- `client/` — React + Vite + Tailwind Glass-Box UI with AES-GCM-256 encrypted IndexedDB vault and offline sync queue.
- `server/` — Express zero-PII API server with inbound PII rejection firewall, rate limiting, security headers, and production SPA serving.

## Local Development

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- API server: `http://localhost:4000`

## Verification

```bash
npm test
npm run check
npm run build
```

## Production Run (Single-Origin Full Stack)

```bash
npm run build
npm run start:prod
```

Open `http://localhost:4000` (serves both the built React app and `/api/*`).

> **Note:** Serve behind HTTPS in production so browsers enable `crypto.subtle` for `AES-GCM-256` IndexedDB vault encryption and `SHA-256` session digests.

## Deployment Options

- **Docker**:
  ```bash
  docker build -t datashadow-web .
  docker run -p 4000:4000 datashadow-web
  ```
- **Render**: Blueprint included in `render.yaml` (`npm ci && npm run build` -> `npm start`, health check `/api/health`).
- **Any Node Host (Railway, Fly.io, VPS)**: Set `NODE_ENV=production`, run `npm ci && npm run build`, and start with `npm start`. See `.env.example` for optional environment variables (`CORS_ORIGIN`, `ALLOW_AUDIT_RESET`, `RATE_LIMIT_MAX`, `TRUST_PROXY`).
