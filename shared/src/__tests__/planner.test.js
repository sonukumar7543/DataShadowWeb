import { describe, expect, it } from 'vitest';
import { classifyProfile, DEMO_PERSONAS, planExecution } from '../index.js';

describe('Computation Classifier & Execution Router', () => {
  const classified = classifyProfile(DEMO_PERSONAS[0].profile);

  it('routes PII & financial ratios strictly LOCAL_ONLY and macro lookup to TRANSFORM_THEN_REMOTE when ONLINE', () => {
    const decisions = planExecution(classified, 'STRICT_ZERO_TRUST', 'ONLINE', 400);
    const byId = Object.fromEntries(decisions.map((d) => [d.taskId, d]));

    expect(byId.pii_redaction_and_digest.target).toBe('LOCAL_ONLY');
    expect(byId.financial_ratios.target).toBe('LOCAL_ONLY');
    expect(byId.local_baseline_score.target).toBe('LOCAL_ONLY');
    expect(byId.feature_bucketing.target).toBe('LOCAL_ONLY');
    expect(byId.macro_benchmark_and_policy_tier.target).toBe('TRANSFORM_THEN_REMOTE');
  });

  it('routes macro benchmark to OFFLINE_DEFERRED when OFFLINE', () => {
    const decisions = planExecution(classified, 'BALANCED', 'OFFLINE', 380);
    const macro = decisions.find((d) => d.taskId === 'macro_benchmark_and_policy_tier');

    expect(macro?.target).toBe('OFFLINE_DEFERRED');
  });

  it('defers remote lookup under RESTRICTED connectivity when STRICT_ZERO_TRUST or payload exceeds threshold', () => {
    const strictRestricted = planExecution(classified, 'STRICT_ZERO_TRUST', 'RESTRICTED', 400);
    const strictMacro = strictRestricted.find(
      (d) => d.taskId === 'macro_benchmark_and_policy_tier',
    );
    expect(strictMacro?.target).toBe('OFFLINE_DEFERRED');

    const balancedLarge = planExecution(classified, 'BALANCED', 'RESTRICTED', 900);
    const largeMacro = balancedLarge.find(
      (d) => d.taskId === 'macro_benchmark_and_policy_tier',
    );
    expect(largeMacro?.target).toBe('OFFLINE_DEFERRED');

    const balancedCompact = planExecution(classified, 'BALANCED', 'RESTRICTED', 420);
    const compactMacro = balancedCompact.find(
      (d) => d.taskId === 'macro_benchmark_and_policy_tier',
    );
    expect(compactMacro?.target).toBe('TRANSFORM_THEN_REMOTE');
  });
});
