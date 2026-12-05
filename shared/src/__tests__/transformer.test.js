import { describe, expect, it } from 'vitest';
import {
  assertMinimizedPayload,
  computeLocalMetrics,
  computeMinimizationStats,
  createEphemeralSalt,
  DEMO_PERSONAS,
  minimizePayload,
  ZeroTrustFirewallError,
} from '../index.js';

describe('Data Minimizer & Outbound Wire Firewall', () => {
  it('strips all CRITICAL_PII and SENSITIVE fields and produces valid minimized payload', async () => {
    const profile = DEMO_PERSONAS[0].profile;
    const metrics = computeLocalMetrics(profile);
    const minimized = await minimizePayload(profile, metrics, 'STRICT_ZERO_TRUST');

    expect(() => assertMinimizedPayload(minimized)).not.toThrow();

    const serialized = JSON.stringify(minimized);
    expect(serialized).not.toContain(profile.fullName);
    expect(serialized).not.toContain(profile.governmentId);
    expect(serialized).not.toContain(profile.email);
    expect(serialized).not.toContain(profile.phone);
    expect(serialized).not.toContain(profile.exactAddress);
    expect(serialized).not.toContain(String(profile.exactMonthlyIncome));
    expect(minimized.sessionDigest).toMatch(/^sha256:/);

    const stats = computeMinimizationStats(profile, minimized);
    expect(stats.fieldsStrippedCount).toBeGreaterThanOrEqual(10);
    expect(stats.reductionPercent).toBeGreaterThan(0);
  });

  it('throws ZeroTrustFirewallError if raw PII keys or embedded patterns are injected', async () => {
    const profile = DEMO_PERSONAS[1].profile;
    const metrics = computeLocalMetrics(profile);
    const minimized = await minimizePayload(profile, metrics, 'STRICT_ZERO_TRUST');

    expect(() =>
      assertMinimizedPayload({
        ...minimized,
        fullName: profile.fullName,
        exactMonthlyIncome: profile.exactMonthlyIncome,
      }),
    ).toThrowError(ZeroTrustFirewallError);

    expect(() =>
      assertMinimizedPayload({
        ...minimized,
        regionCode: 'leak@email.com',
      }),
    ).toThrowError(ZeroTrustFirewallError);

    expect(() =>
      assertMinimizedPayload({
        ...minimized,
        sessionDigest: 'sha256:abcd1234567890ef12345678',
      }),
    ).not.toThrow();
  });

  it('produces distinct unlinkable sessionDigests when using different ephemeral salts', async () => {
    const profile = DEMO_PERSONAS[0].profile;
    const metrics = computeLocalMetrics(profile);
    const saltA = createEphemeralSalt();
    const saltB = createEphemeralSalt();
    expect(saltA).not.toBe(saltB);

    const pA = await minimizePayload(profile, metrics, 'STRICT_ZERO_TRUST', saltA);
    const pB = await minimizePayload(profile, metrics, 'STRICT_ZERO_TRUST', saltB);
    expect(pA.sessionDigest).not.toBe(pB.sessionDigest);
  });
});
