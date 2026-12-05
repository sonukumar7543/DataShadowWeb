import { describe, expect, it } from 'vitest';
import { analyzeArbitraryInput, PLAYGROUND_PRESETS } from '../index.js';

describe('Domain-Agnostic Arbitrary Data Analyzer', () => {
  it('classifies and minimizes healthcare JSON without leaking PII in outbound payload', () => {
    const result = analyzeArbitraryInput(PLAYGROUND_PRESETS[0].content);

    expect(result.mode).toBe('JSON_OBJECT');
    expect(result.strippedCount).toBeGreaterThanOrEqual(4);
    expect(result.remainingPatternsInOutbound).toBe(0);

    const outJson = JSON.stringify(result.minimizedOutput);
    expect(outJson).not.toContain('Priya Nair');
    expect(outJson).not.toContain('priya.nair@healthmail.org');
    expect(outJson).not.toContain('4455 6677 8899');
  });

  it('classifies and redacts unstructured free-text PII safely', () => {
    const result = analyzeArbitraryInput(PLAYGROUND_PRESETS[2].content);

    expect(result.mode).toBe('FREE_TEXT');
    expect(result.classifications[0].sensitivity).toBe('CRITICAL_PII');
    expect(result.classifications[0].executionTarget).toBe('LOCAL_ONLY');
    expect(result.remainingPatternsInOutbound).toBe(0);
    expect(result.minimizedOutput.redactedSafeExcerpt).not.toContain('ABCDE1234F');
    expect(result.minimizedOutput.redactedSafeExcerpt).not.toContain('rohan@example.com');
  });
});
