import { describe, expect, it } from 'vitest';
import {
  computeLocalMetrics,
  DEFAULT_POLICY_BUNDLE,
  DEMO_PERSONAS,
  evaluateMinimizedPolicy,
  minimizePayload,
  reconstructResult,
} from '../index.js';

describe('Client-Side Result Reconstructor', () => {
  it('merges non-PII server evaluation with local raw state to compute exact personalized figures', async () => {
    const profile = DEMO_PERSONAS[2].profile;
    const localMetrics = computeLocalMetrics(profile);
    const minimized = await minimizePayload(profile, localMetrics, 'STRICT_ZERO_TRUST');
    const serverResponse = evaluateMinimizedPolicy(minimized, DEFAULT_POLICY_BUNDLE, 'eval-test-1');

    const report = reconstructResult(profile, localMetrics, serverResponse, 'REMOTE_ZERO_PII');

    expect(report.applicantGreeting).toContain('Lucas');
    expect(report.evaluationSource).toBe('REMOTE_ZERO_PII');
    expect(report.exactDtiPercent).toBe(localMetrics.dtiPercent);
    expect(report.exactEstimatedMonthlyEmi).toBeGreaterThan(0);
    expect(report.exactTotalInterest).toBeGreaterThan(0);
    expect(report.debtReductionTargetAmount).toBeGreaterThan(0);
    expect(report.recommendations.length).toBeGreaterThanOrEqual(2);
  });
});
