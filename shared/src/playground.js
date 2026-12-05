import { maxSensitivity, redactDetectedPii, scanArbitraryText } from './classifier.js';
import { FORBIDDEN_RAW_KEYS } from './transformer.js';

const SENSITIVE_KEY_HINTS = [
  { regex: /(name|email|phone|mobile|ssn|pan|aadhaar|passport|address|token|secret|password)/i, level: 'CRITICAL_PII' },
  { regex: /(income|salary|debt|balance|savings|dob|birth|diagnosis|symptom|medical|patient|account|tax)/i, level: 'SENSITIVE' },
  { regex: /(amount|tenure|role|employment|category|type|count|age|experience)/i, level: 'DERIVABLE' },
];

export const PLAYGROUND_PRESETS = [
  {
    id: 'medical-intake',
    label: 'Healthcare Intake JSON',
    content: JSON.stringify(
      {
        patientName: 'Priya Nair',
        email: 'priya.nair@healthmail.org',
        phone: '987-654-3210',
        aadhaar: '4455 6677 8899',
        diagnosisNotes: 'Recurring migraine, prescribed sumatriptan 50mg; bill INR 4500',
        ageYears: 32,
        regionCode: 'IN-MH',
        visitType: 'TELECONSULT',
      },
      null,
      2,
    ),
  },
  {
    id: 'hr-payroll',
    label: 'HR & Salary Matcher JSON',
    content: JSON.stringify(
      {
        fullName: 'Jordan Vance',
        ssn: '123-45-6789',
        exactAddress: '88 Market St, San Francisco, CA',
        currentSalary: 148000,
        yearsExperience: 6,
        roleLevel: 'SENIOR_ENGINEER',
        regionCode: 'US-CA',
      },
      null,
      2,
    ),
  },
  {
    id: 'unstructured-note',
    label: 'Free-Text Support Note',
    content:
      'Applicant Rohan Kapoor (PAN ABCDE1234F, email rohan@example.com, phone +1-415-555-0144) requested $18,500 consolidation loan.',
  },
];

function classifyArbitraryKey(key, value) {
  let sensitivity = 'PUBLIC';
  if (FORBIDDEN_RAW_KEYS.has(key)) {
    sensitivity = 'CRITICAL_PII';
  }
  for (const hint of SENSITIVE_KEY_HINTS) {
    if (hint.regex.test(key)) {
      sensitivity = maxSensitivity(sensitivity, hint.level);
    }
  }

  const textVal = typeof value === 'string' ? value : JSON.stringify(value ?? '');
  const patterns = scanArbitraryText(textVal);
  for (const p of patterns) {
    sensitivity = maxSensitivity(sensitivity, p.severity);
  }

  return { sensitivity, patterns };
}

function magnitudeBand(num) {
  const abs = Math.abs(num);
  if (abs < 100) return 'BAND_UNDER_100';
  if (abs < 1000) return 'BAND_100_1K';
  if (abs < 10000) return 'BAND_1K_10K';
  if (abs < 100000) return 'BAND_10K_100K';
  return 'BAND_100K_PLUS';
}

/**
 * Domain-agnostic analyzer for arbitrary JSON payloads or unstructured text.
 * Demonstrates classification, local vs remote routing, and zero-PII minimization
 * for any arbitrary domain.
 */
export function analyzeArbitraryInput(rawInput) {
  const trimmed = (rawInput ?? '').trim();
  const rawBytes = new TextEncoder().encode(trimmed).length;

  let parsed = null;
  let mode = 'FREE_TEXT';
  if (trimmed.startsWith('{')) {
    try {
      const candidate = JSON.parse(trimmed);
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsed = candidate;
        mode = 'JSON_OBJECT';
      }
    } catch {
      mode = 'FREE_TEXT';
    }
  }

  if (mode === 'JSON_OBJECT' && parsed) {
    const classifications = [];
    const minimized = {
      schemaMode: 'DOMAIN_AGNOSTIC_ZERO_PII',
      derivedFeatures: {},
      publicContext: {},
    };

    for (const [key, value] of Object.entries(parsed)) {
      const { sensitivity, patterns } = classifyArbitraryKey(key, value);
      const executionTarget =
        sensitivity === 'CRITICAL_PII' || sensitivity === 'SENSITIVE'
          ? 'LOCAL_ONLY'
          : 'TRANSFORM_THEN_REMOTE';

      classifications.push({
        field: key,
        sensitivity,
        executionTarget,
        patterns,
      });

      if (sensitivity === 'PUBLIC') {
        minimized.publicContext[key] = value;
      } else if (sensitivity === 'DERIVABLE') {
        if (typeof value === 'number') {
          minimized.derivedFeatures[`${key}Band`] = magnitudeBand(value);
        } else if (typeof value === 'string') {
          minimized.derivedFeatures[key] = redactDetectedPii(value);
        } else {
          minimized.derivedFeatures[key] = value;
        }
      } else if (typeof value === 'number') {
        minimized.derivedFeatures[`${key}Magnitude`] = magnitudeBand(value);
      }
    }

    const outboundJson = JSON.stringify(minimized, null, 2);
    const outboundBytes = new TextEncoder().encode(outboundJson).length;
    const strippedCount = classifications.filter((c) => c.executionTarget === 'LOCAL_ONLY').length;
    const reductionPercent =
      rawBytes > 0 ? Math.max(0, Math.round(((rawBytes - outboundBytes) / rawBytes) * 100)) : 0;

    return {
      mode,
      classifications,
      minimizedOutput: minimized,
      rawBytes,
      outboundBytes,
      strippedCount,
      reductionPercent,
      remainingPatternsInOutbound: scanArbitraryText(outboundJson).length,
    };
  }

  // Unstructured free-text mode
  const patterns = scanArbitraryText(trimmed);
  const redactedText = redactDetectedPii(trimmed);
  const hasCritical = patterns.some((p) => p.severity === 'CRITICAL_PII');
  const sensitivity = hasCritical ? 'CRITICAL_PII' : patterns.length > 0 ? 'SENSITIVE' : 'PUBLIC';

  const minimized = {
    schemaMode: 'FREE_TEXT_MINIMIZED',
    characterCount: trimmed.length,
    detectedPiiCount: patterns.length,
    detectedRuleTypes: Array.from(new Set(patterns.map((p) => p.rule))),
    redactedSafeExcerpt: redactedText,
  };

  const outboundJson = JSON.stringify(minimized, null, 2);
  const outboundBytes = new TextEncoder().encode(outboundJson).length;

  return {
    mode,
    classifications: [
      {
        field: 'unstructuredText',
        sensitivity,
        executionTarget: sensitivity === 'PUBLIC' ? 'TRANSFORM_THEN_REMOTE' : 'LOCAL_ONLY',
        patterns,
      },
    ],
    minimizedOutput: minimized,
    rawBytes,
    outboundBytes,
    strippedCount: patterns.length,
    reductionPercent:
      rawBytes > 0 ? Math.max(0, Math.round(((rawBytes - outboundBytes) / rawBytes) * 100)) : 0,
    remainingPatternsInOutbound: scanArbitraryText(outboundJson).length,
  };
}
