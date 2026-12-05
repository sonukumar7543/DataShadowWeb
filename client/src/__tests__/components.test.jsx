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
  it('renders App root shell cleanly', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('DataShadow Web');
    expect(html).toContain('1. Local Vault &amp; Classifier');
    expect(html).toContain('2. Execution Router &amp; Wire Minimization');
    expect(html).toContain('3. Client Reconstruction &amp; Server Audit');
  });

  it('renders ProfileVaultPanel with live escalation badges and vault encryption status', () => {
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

    expect(html).toContain('IndexedDB Vault Encrypted at Rest');
    expect(html).toContain('AES-GCM-256');
    expect(html).toContain('CRITICAL_PII');
    expect(html).toContain('ESCALATED');
    expect(html).toContain('EMAIL_PATTERN');
    expect(html).toContain('PAN_PATTERN');
  });

  it('renders ExecutionRouterPanel with Wire Diff and Firewall Violation Proof', async () => {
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

    expect(html).toContain('Zero-Trust Firewall Violation Test: BLOCKED AS EXPECTED');
    expect(html).toContain('HTTP 400');
    expect(html).toContain('RAW LOCAL VAULT (NEVER SENT)');
    expect(html).toContain('MINIMIZED WIRE PAYLOAD (0 PII)');
    expect(html).toContain(`-${stats.reductionPercent}% Wire Bytes`);
  });

  it('renders ReconstructedOutputPanel with exact local EMI and server policy tier', async () => {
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
    expect(html).toContain(evaluation.policyTier);
    expect(html).toContain('Estimated Monthly EMI');
    expect(html).toContain('Personalized Action Plan');
  });
});
