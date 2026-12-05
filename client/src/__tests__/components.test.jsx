import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  classifyProfile,
  computeLocalMetrics,
  computeMinimizationStats,
  DEFAULT_POLICY_BUNDLE,
  DEMO_PERSONAS,
  evaluateMinimizedPolicy,
  minimizePayload,
  planExecution,
  reconstructResult,
} from '@datashadow/shared';
import { App } from '../App.jsx';
import { ExecutionRouterPanel } from '../components/ExecutionRouterPanel.jsx';
import { ProfileVaultPanel } from '../components/ProfileVaultPanel.jsx';
import { ReconstructedOutputPanel } from '../components/ReconstructedOutputPanel.jsx';

describe('Client Glass-Box UI Components', () => {
  it('renders App root shell with 3-step beginner guide cleanly', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('DataShadow Web');
    expect(html).toContain('New here? How DataShadow protects your personal data in 3 simple steps:');
    expect(html).toContain('1. Your Private Details');
    expect(html).toContain('2. Privacy Filter &amp; What Gets Sent');
    expect(html).toContain('3. Your Loan Plan &amp; Server Proof');
  });

  it('renders ProfileVaultPanel with plain-English privacy badges and scanner alerts', () => {
    const profile = DEMO_PERSONAS[0].profile;
    const classified = classifyProfile(profile);

    const html = renderToStaticMarkup(
      <ProfileVaultPanel
        profile={profile}
        classified={classified}
        activePersonaId={DEMO_PERSONAS[0].id}
        onSelectPersona={() => {}}
        onChangeProfile={() => {}}
        vaultMeta={{
          encrypted: true,
          algorithm: 'AES-GCM-256',
          ivPreview: 'abcdef123456',
          savedAt: '2026-12-05T12:00:00.000Z',
        }}
      />,
    );

    expect(html).toContain('Saved securely in your browser (Encrypted)');
    expect(html).toContain('AES-GCM-256');
    expect(html).toContain('Never Shared');
    expect(html).toContain('Auto-Protected');
    expect(html).toContain('Email Address');
    expect(html).toContain('Indian PAN ID');
  });

  it('renders ExecutionRouterPanel with Simple Summary comparison and Privacy Lock Proof', async () => {
    const profile = DEMO_PERSONAS[0].profile;
    const classified = classifyProfile(profile);
    const localMetrics = computeLocalMetrics(profile);
    const minimized = await minimizePayload(profile, localMetrics, 'STRICT_ZERO_TRUST');
    const stats = computeMinimizationStats(profile, minimized);
    const decisions = planExecution(classified, 'STRICT_ZERO_TRUST', 'ONLINE', stats.outboundBytes);

    const html = renderToStaticMarkup(
      <ExecutionRouterPanel
        profile={profile}
        localMetrics={localMetrics}
        routingDecisions={decisions}
        minimizedPayload={minimized}
        minimizationStats={stats}
        firewallTestResult={{
          status: 'BLOCKED_AS_EXPECTED',
          clientBlockedMessage: 'Zero-Trust Firewall blocked outbound transmission.',
          clientViolations: ['Forbidden raw PII/sensitive key "fullName" detected.'],
          serverStatus: 400,
          serverMessage: 'Server inbound firewall rejected request.',
          serverViolations: ['Forbidden raw PII/sensitive field "fullName" rejected.'],
        }}
        onDismissFirewallTest={() => {}}
      />,
    );

    expect(html).toContain('Privacy Lock Test Passed: Raw Data Was Blocked!');
    expect(html).toContain('HTTP 400');
    expect(html).toContain('Kept on Your Device (Never Sent)');
    expect(html).toContain('Safe Summary Sent to Server');
    expect(html).toContain(`${stats.reductionPercent}% smaller payload`);
    expect(html).toContain('Simple View');
    expect(html).toContain('Technical JSON');
  });

  it('renders ReconstructedOutputPanel with plain-English payment plan and tier', async () => {
    const profile = DEMO_PERSONAS[0].profile;
    const localMetrics = computeLocalMetrics(profile);
    const minimized = await minimizePayload(profile, localMetrics, 'STRICT_ZERO_TRUST');
    const evaluation = evaluateMinimizedPolicy(minimized, DEFAULT_POLICY_BUNDLE, 'eval-ui-test');
    const report = reconstructResult(profile, localMetrics, evaluation, 'REMOTE_ZERO_PII');

    const html = renderToStaticMarkup(
      <ReconstructedOutputPanel
        report={report}
        serverEvaluation={evaluation}
        minimizedPayload={minimized}
        auditLog={[]}
        onRefreshAudit={() => {}}
        onClearAudit={() => {}}
      />,
    );

    expect(html).toContain('Zero-Trust Financial Plan for Aarav');
    expect(html).toContain('Best Tier (Prime+)');
    expect(html).toContain('Monthly Payment (EMI)');
    expect(html).toContain('Recommended Next Steps');
  });
});
