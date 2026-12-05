import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import {
  assertMinimizedPayload,
  DEFAULT_POLICY_BUNDLE,
  evaluateMinimizedPolicy,
  FORBIDDEN_RAW_KEYS,
  scanArbitraryText,
  SESSION_DIGEST_REGEX,
  ZeroTrustFirewallError,
} from '@datashadow/shared';

const MAX_AUDIT_ENTRIES = 50;

function collectRawPiiViolations(value, fieldPath, violations, rejectedKeys) {
  if (value === null || value === undefined) {
    return;
  }

  if (typeof value === 'string') {
    if (fieldPath === 'sessionDigest' && SESSION_DIGEST_REGEX.test(value)) {
      return;
    }
    const matches = scanArbitraryText(value);
    for (const match of matches) {
      violations.push(
        `Inbound regex match at "${fieldPath}": ${match.label} (${match.rule}, sample ${match.redactedSample}).`,
      );
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, idx) =>
      collectRawPiiViolations(item, `${fieldPath}[${idx}]`, violations, rejectedKeys),
    );
    return;
  }

  if (typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      const nextPath = fieldPath ? `${fieldPath}.${key}` : key;
      if (FORBIDDEN_RAW_KEYS.has(key)) {
        rejectedKeys.push(nextPath);
        violations.push(`Forbidden raw PII/sensitive field "${nextPath}" rejected at server firewall.`);
      }
      collectRawPiiViolations(child, nextPath, violations, rejectedKeys);
    }
  }
}

function createRateLimiter({ windowMs, maxRequests }) {
  const buckets = new Map();

  return function rateLimit(req, res, next) {
    if (maxRequests <= 0) {
      next();
      return;
    }

    const now = Date.now();
    const key = req.ip || 'unknown';
    let entry = buckets.get(key);

    if (!entry || now > entry.resetAt) {
      entry = { count: 1, resetAt: now + windowMs };
      buckets.set(key, entry);
      if (buckets.size > 2000) {
        for (const [k, v] of buckets.entries()) {
          if (now > v.resetAt) buckets.delete(k);
        }
      }
      next();
      return;
    }

    entry.count += 1;
    if (entry.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please slow down and retry shortly.',
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    next();
  };
}

export function createApp(options = {}) {
  const isProduction = options.isProduction ?? process.env.NODE_ENV === 'production';
  const serveClient =
    options.serveClient ?? (isProduction || process.env.SERVE_CLIENT === 'true');
  const corsOriginEnv = options.corsOrigin ?? process.env.CORS_ORIGIN ?? '';
  const allowedOrigins = corsOriginEnv
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const trustProxy =
    options.trustProxy ??
    (process.env.TRUST_PROXY === 'true' ||
      (process.env.TRUST_PROXY !== 'false' && isProduction));
  const rateLimitWindowMs =
    options.rateLimitWindowMs ?? Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);
  const rateLimitMax =
    options.rateLimitMax ?? Number(process.env.RATE_LIMIT_MAX ?? 120);
  const allowAuditReset =
    options.allowAuditReset ?? process.env.ALLOW_AUDIT_RESET !== 'false';

  const app = express();
  const auditRingBuffer = [];

  app.disable('x-powered-by');
  if (trustProxy) {
    app.set('trust proxy', 1);
  }

  function recordAudit(entry) {
    auditRingBuffer.unshift(entry);
    if (auditRingBuffer.length > MAX_AUDIT_ENTRIES) {
      auditRingBuffer.length = MAX_AUDIT_ENTRIES;
    }
  }

  // Baseline security headers
  const connectSrc =
    allowedOrigins.length > 0 ? `'self' ${allowedOrigins.join(' ')}` : "'self'";
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src ${connectSrc}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`,
    );
    next();
  });

  if (allowedOrigins.length > 0) {
    app.use(
      cors({
        origin(origin, callback) {
          if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
          }
          callback(null, false);
        },
      }),
    );
  } else if (!isProduction) {
    app.use(cors());
  }

  const apiRateLimiter = createRateLimiter({
    windowMs: rateLimitWindowMs,
    maxRequests: rateLimitMax,
  });
  app.use('/api', apiRateLimiter);

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'datashadow-zero-pii-server',
      environment: isProduction ? 'production' : 'development',
      policyVersion: DEFAULT_POLICY_BUNDLE.version,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/policy-bundle', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(DEFAULT_POLICY_BUNDLE);
  });

  /**
   * Inbound Zero-Trust Firewall middleware:
   * Rejects any payload containing raw PII keys, regex PII patterns, or unapproved fields.
   */
  function rejectRawPII(req, res, next) {
    const body = req.body;
    const violations = [];
    const rejectedKeys = [];

    collectRawPiiViolations(body, '', violations, rejectedKeys);

    try {
      assertMinimizedPayload(body);
    } catch (err) {
      if (err instanceof ZeroTrustFirewallError) {
        for (const v of err.violations) {
          if (!violations.includes(v)) {
            violations.push(v);
          }
        }
      } else {
        violations.push('Malformed or unverified payload.');
      }
    }

    if (violations.length > 0) {
      const payloadBytes = Buffer.byteLength(JSON.stringify(body ?? {}), 'utf8');
      recordAudit({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        receivedAt: new Date().toISOString(),
        endpoint: req.originalUrl,
        payload: {
          blockedAtFirewall: true,
          rejectedKeys,
          receivedKeyCount:
            body && typeof body === 'object' && !Array.isArray(body)
              ? Object.keys(body).length
              : 0,
        },
        payloadBytes,
        firewallStatus: 'BLOCKED_RAW_PII',
        rejectionReasons: violations,
      });

      res.status(400).json({
        error: 'ZERO_TRUST_FIREWALL_REJECTION',
        message:
          'Server inbound firewall rejected request containing raw PII, unminimized fields, or invalid schema.',
        violations,
      });
      return;
    }

    next();
  }

  app.post('/api/evaluate', rejectRawPII, (req, res) => {
    const minimized = req.body;
    const evaluationId = `eval-${crypto.randomUUID().slice(0, 8)}`;
    const evaluation = evaluateMinimizedPolicy(minimized, DEFAULT_POLICY_BUNDLE, evaluationId);

    const payloadBytes = Buffer.byteLength(JSON.stringify(minimized), 'utf8');
    recordAudit({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      receivedAt: new Date().toISOString(),
      endpoint: req.originalUrl,
      payload: minimized,
      payloadBytes,
      firewallStatus: 'PASSED_ZERO_PII',
    });

    res.json(evaluation);
  });

  app.get('/api/audit-log', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      entries: auditRingBuffer,
      totalEntries: auditRingBuffer.length,
    });
  });

  app.delete('/api/audit-log', (_req, res) => {
    if (!allowAuditReset) {
      res.status(403).json({
        error: 'AUDIT_RESET_DISABLED',
        message: 'Audit log clearing is disabled by server policy.',
      });
      return;
    }
    auditRingBuffer.length = 0;
    res.json({ cleared: true, totalEntries: 0 });
  });

  // Always return JSON 404 for unknown API endpoints instead of SPA HTML fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'API endpoint not found.',
    });
  });

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const defaultClientDist = path.resolve(__dirname, '../../client/dist');
  const clientDist = options.clientDist ?? defaultClientDist;
  const hasBuiltClient = fs.existsSync(path.join(clientDist, 'index.html'));

  if (serveClient && hasBuiltClient) {
    app.use(
      express.static(clientDist, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      const info = {
        service: 'DataShadow Zero-PII API Server',
        status: 'ok',
        frontendUrl: 'http://localhost:5173/',
        endpoints: [
          'GET /api/health',
          'GET /api/policy-bundle',
          'POST /api/evaluate',
          'GET /api/audit-log',
          'DELETE /api/audit-log',
        ],
      };

      if (req.accepts(['html', 'json']) === 'html') {
        res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>DataShadow Zero-PII API Server</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #020617; color: #e2e8f0; padding: 2.5rem; line-height: 1.6; }
      .card { max-width: 640px; margin: 0 auto; background: #0f172a; border: 1px solid #1e293b; border-radius: 14px; padding: 1.5rem 2rem; }
      h1 { margin-top: 0; font-size: 1.25rem; color: #34d399; }
      a { color: #38bdf8; text-decoration: none; }
      a:hover { text-decoration: underline; }
      code { background: #1e293b; padding: 0.15rem 0.4rem; border-radius: 4px; font-size: 0.9em; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>DataShadow Web — Zero-PII API Server</h1>
      <p>This port serves the Zero-PII backend API. Open the interactive Glass-Box UI at:</p>
      <p><a href="http://localhost:5173/"><strong>http://localhost:5173/</strong></a></p>
      <h2>Available API Endpoints</h2>
      <ul>
        <li><a href="/api/health"><code>GET /api/health</code></a> — Service health &amp; policy version</li>
        <li><a href="/api/policy-bundle"><code>GET /api/policy-bundle</code></a> — Offline-cacheable macro policy rules</li>
        <li><code>POST /api/evaluate</code> — Zero-PII policy evaluation (blocks raw PII)</li>
        <li><a href="/api/audit-log"><code>GET /api/audit-log</code></a> — Live server audit payload inspector</li>
      </ul>
    </div>
  </body>
</html>`);
        return;
      }

      res.json(info);
    });
  }

  // JSON parse / payload size / fallback error handler
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      res.status(400).json({
        error: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
      });
      return;
    }
    if (err?.type === 'entity.too.large') {
      res.status(413).json({
        error: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds 64kb limit.',
      });
      return;
    }
    res.status(500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Unexpected server error.',
    });
  });

  return app;
}
