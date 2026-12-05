import { describe, expect, it } from 'vitest';
import {
  classifyProfile,
  DEMO_PERSONAS,
  redactDetectedPii,
  scanArbitraryText,
} from '../index.js';

describe('Sensitive-Data Classifier', () => {
  it('assigns expected schema sensitivity levels to profile fields', () => {
    const classified = classifyProfile(DEMO_PERSONAS[0].profile);

    expect(classified.fullName.effectiveSensitivity).toBe('CRITICAL_PII');
    expect(classified.governmentId.effectiveSensitivity).toBe('CRITICAL_PII');
    expect(classified.email.effectiveSensitivity).toBe('CRITICAL_PII');
    expect(classified.exactMonthlyIncome.effectiveSensitivity).toBe('SENSITIVE');
    expect(classified.requestedLoanAmount.effectiveSensitivity).toBe('DERIVABLE');
    expect(classified.currency.effectiveSensitivity).toBe('PUBLIC');
    expect(classified.regionCode.effectiveSensitivity).toBe('PUBLIC');
  });

  it('detects emails, phones, SSN, PAN, and Aadhaar patterns in arbitrary text', () => {
    const text =
      'Reach me at jane.doe@example.com or 415-555-0199. IDs: ABCDE1234F, 123-45-6789, 1234 5678 9012.';
    const matches = scanArbitraryText(text);
    const rules = matches.map((m) => m.rule);

    expect(rules).toContain('EMAIL_PATTERN');
    expect(rules).toContain('PHONE_OR_10DIGIT_ID');
    expect(rules).toContain('PAN_PATTERN');
    expect(rules).toContain('SSN_PATTERN');
    expect(rules).toContain('AADHAAR_OR_12DIGIT_ID');
  });

  it('auto-escalates SENSITIVE free-text notes to CRITICAL_PII when PII is embedded', () => {
    const profile = {
      ...DEMO_PERSONAS[0].profile,
      rawExpenseNotes: 'Send receipt to personal.leak@domain.org and PAN ZZZZZ9999Z',
    };
    const classified = classifyProfile(profile);

    expect(classified.rawExpenseNotes.baseSensitivity).toBe('SENSITIVE');
    expect(classified.rawExpenseNotes.effectiveSensitivity).toBe('CRITICAL_PII');
    expect(classified.rawExpenseNotes.escalated).toBe(true);
    expect(classified.rawExpenseNotes.detectedPatterns.length).toBeGreaterThanOrEqual(2);
  });

  it('redacts detected PII tokens in local preview', () => {
    const redacted = redactDetectedPii('Email aarav@test.com or call 415-555-0192');
    expect(redacted).not.toContain('aarav@test.com');
    expect(redacted).not.toContain('415-555-0192');
    expect(redacted).toContain('[REDACTED:EMAIL_PATTERN]');
  });
});
