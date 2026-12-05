import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { computeLocalMetrics, DEMO_PERSONAS, minimizePayload } from '@datashadow/shared';
import { createApp } from '../app.js';

describe('Zero-PII Express Server & Inbound Firewall', () => {
  it('serves dev root info page and health/policy bundle endpoints', async () => {
    const app = createApp({ isProduction: false, serveClient: false });
    const root = await request(app).get('/').set('Accept', 'application/json');
    expect(root.status).toBe(200);
    expect(root.body.status).toBe('ok');
    expect(root.body.frontendUrl).toBe('http://localhost:5173/');

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-frame-options']).toBe('DENY');
    expect(health.headers['referrer-policy']).toBe('no-referrer');
    expect(health.headers['x-powered-by']).toBeUndefined();

    const policy = await request(app).get('/api/policy-bundle');
    expect(policy.status).toBe(200);
    expect(policy.body.version).toBeTruthy();
    expect(policy.body.baseRatesByTier.PRIME_PLUS).toBeDefined();
  });

  it('evaluates minimized payloads (200) and stores zero PII or raw IP in audit log', async () => {
    const app = createApp({ isProduction: false, serveClient: false });
    const profile = DEMO_PERSONAS[0].profile;
    const metrics = computeLocalMetrics(profile);
    const minimized = await minimizePayload(profile, metrics, 'STRICT_ZERO_TRUST');

    const res = await request(app).post('/api/evaluate').send(minimized);
    expect(res.status).toBe(200);
    expect(res.body.zeroPiiVerified).toBe(true);
    expect(res.body.policyTier).toBeTruthy();
    expect(res.body.aprRange).toBeDefined();

    const audit = await request(app).get('/api/audit-log');
    expect(audit.status).toBe(200);
    expect(audit.body.totalEntries).toBe(1);
    expect(audit.body.entries[0].firewallStatus).toBe('PASSED_ZERO_PII');
    expect(audit.body.entries[0].sourceIp).toBeUndefined();

    const auditJson = JSON.stringify(audit.body);
    expect(auditJson).not.toContain(profile.fullName);
    expect(auditJson).not.toContain(profile.governmentId);
    expect(auditJson).not.toContain(profile.email);
  });

  it('blocks raw PII keys and regex PII patterns with HTTP 400 and logs rejection without storing raw PII', async () => {
    const app = createApp({ isProduction: false, serveClient: false });
    const rawProfile = DEMO_PERSONAS[1].profile;

    const rejected = await request(app).post('/api/evaluate').send(rawProfile);
    expect(rejected.status).toBe(400);
    expect(rejected.body.error).toBe('ZERO_TRUST_FIREWALL_REJECTION');
    expect(rejected.body.violations.length).toBeGreaterThan(0);

    const audit = await request(app).get('/api/audit-log');
    expect(audit.status).toBe(200);
    expect(audit.body.entries[0].firewallStatus).toBe('BLOCKED_RAW_PII');
    expect(JSON.stringify(audit.body)).not.toContain(rawProfile.email);
    expect(JSON.stringify(audit.body)).not.toContain(rawProfile.governmentId);

    const cleared = await request(app).delete('/api/audit-log');
    expect(cleared.status).toBe(200);
    expect(cleared.body.totalEntries).toBe(0);
  });

  it('serves built SPA in production mode while keeping JSON 404 for unknown /api routes', async () => {
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'datashadow-dist-'));
    try {
      fs.writeFileSync(
        path.join(tmpDist, 'index.html'),
        '<!doctype html><html><head><title>DataShadow Web Prod</title></head><body><div id="root"></div></body></html>',
      );

      const app = createApp({
        isProduction: true,
        serveClient: true,
        clientDist: tmpDist,
        allowAuditReset: false,
      });

      const rootHtml = await request(app).get('/');
      expect(rootHtml.status).toBe(200);
      expect(rootHtml.text).toContain('DataShadow Web Prod');
      expect(rootHtml.headers['cache-control']).toBe('no-cache');

      const spaFallback = await request(app).get('/some-client-route');
      expect(spaFallback.status).toBe(200);
      expect(spaFallback.text).toContain('DataShadow Web Prod');

      const unknownApi = await request(app).get('/api/does-not-exist');
      expect(unknownApi.status).toBe(404);
      expect(unknownApi.body.error).toBe('NOT_FOUND');

      const lockedDelete = await request(app).delete('/api/audit-log');
      expect(lockedDelete.status).toBe(403);
      expect(lockedDelete.body.error).toBe('AUDIT_RESET_DISABLED');
    } finally {
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
  });

  it('returns clean JSON errors for malformed JSON and enforces API rate limiting', async () => {
    const app = createApp({
      isProduction: true,
      serveClient: false,
      rateLimitWindowMs: 60_000,
      rateLimitMax: 3,
    });

    const badJson = await request(app)
      .post('/api/evaluate')
      .set('Content-Type', 'application/json')
      .send('{"brokenJson": ');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error).toBe('INVALID_JSON');

    await request(app).get('/api/health').expect(200);
    await request(app).get('/api/health').expect(200);
    const limited = await request(app).get('/api/health');
    expect(limited.status).toBe(429);
    expect(limited.body.error).toBe('RATE_LIMIT_EXCEEDED');
  });
});
