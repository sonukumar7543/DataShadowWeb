# DataShadow Web

**Keep personal data on your device — not on someone else's server.**

Most web apps send your full name, ID, email, and exact salary to a backend server just to calculate a result. **DataShadow Web** flips that assumption:

1. **Spots private fields on your device** (names, IDs, emails, phones, exact income, and even hidden PII inside free-text notes).
2. **Does private math locally in your browser** (debt ratio, credit score, savings buffer, and encrypted storage).
3. **Sends only safe, anonymous ranges** (like *"Low Debt"* or *"Strong Savings"*) after passing an outbound privacy firewall.
4. **Works even offline** using cached rules and an automatic sync queue.
5. **Personalizes the final result in your browser** so you get exact monthly numbers without ever exposing raw data.

---

## Project Folders
- `shared/` — Core privacy classifier, router, minimizer, firewall, and loan calculator (pure JS, tested in Node).
- `client/` — Easy-to-read React + Tailwind web app with an optional **Technical JSON** view for developers & judges.
- `server/` — Express API server with an inbound privacy firewall (blocks raw PII with `HTTP 400`) and live **What Server Saw** audit log.

---

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

- Open the web app: `http://localhost:5173`
- API server runs on: `http://localhost:4000`

---

## Run Tests & Build

```bash
npm test
npm run check
npm run build
```

---

## Run in Production Mode

```bash
npm run build
npm run start:prod
```

Open `http://localhost:4000` (serves both the built React app and `/api/*`).

> **Note:** Deploy behind HTTPS in production so browsers enable `crypto.subtle` for `AES-GCM-256` IndexedDB vault encryption, `SHA-256` session digests, and the offline Service Worker (`/sw.js`).

---

## Deploy Anywhere

- **Render**: One-click blueprint included in `render.yaml` (`npm ci && npm run build` → `npm start`, health check `/api/health`).
- **Docker**:
  ```bash
  docker build -t datashadow-web .
  docker run -p 4000:4000 datashadow-web
  ```
- **Railway / Fly.io / VPS**: Set `NODE_ENV=production`, build with `npm ci && npm run build`, start with `npm start`. See `.env.example` for optional environment variables.
