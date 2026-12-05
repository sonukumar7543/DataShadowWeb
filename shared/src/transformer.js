import { redactDetectedPii, scanArbitraryText } from './classifier.js';

export const FORBIDDEN_RAW_KEYS = new Set([
  'fullName',
  'governmentId',
  'email',
  'phone',
  'exactAddress',
  'dateOfBirth',
  'exactMonthlyIncome',
  'exactMonthlyDebt',
  'exactSavingsBalance',
  'rawExpenseNotes',
  'requestedLoanAmount',
  'ssn',
  'pan',
  'aadhaar',
  'address',
  'dob',
  'salary',
]);

export const ALLOWED_OUTBOUND_KEYS = new Set([
  'schemaVersion',
  'sessionDigest',
  'timestamp',
  'privacyMode',
  'incomeBand',
  'dtiBucket',
  'utilizationTier',
  'ageBracket',
  'loanBracket',
  'loanTenureMonths',
  'employmentType',
  'dependentsCount',
  'currency',
  'regionCode',
]);

export const SESSION_DIGEST_REGEX = /^(?:sha256:[a-f0-9]{16,64}|fnv1a:[a-f0-9]{8})$/i;

export class ZeroTrustFirewallError extends Error {
  constructor(message, violations) {
    super(message);
    this.name = 'ZeroTrustFirewallError';
    this.violations = violations;
  }
}

const CURRENCY_TO_USD_FACTOR = {
  USD: 1,
  EUR: 1.08,
  INR: 1 / 84,
};

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function calculateAgeYears(dateOfBirth, referenceDate = new Date()) {
  const parsed = new Date(dateOfBirth);
  if (Number.isNaN(parsed.getTime())) {
    return 30;
  }
  let age = referenceDate.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = referenceDate.getUTCMonth() - parsed.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && referenceDate.getUTCDate() < parsed.getUTCDate())
  ) {
    age -= 1;
  }
  return Math.max(18, Math.min(100, age));
}

/**
 * Computes exact financial ratios and baseline credit readiness strictly inside
 * client memory without transmitting raw numbers.
 */
export function computeLocalMetrics(profile) {
  const income = Math.max(1, profile.exactMonthlyIncome);
  const debt = Math.max(0, profile.exactMonthlyDebt);
  const savings = Math.max(0, profile.exactSavingsBalance);

  const dtiPercent = round2((debt / income) * 100);
  const disposableIncome = round2(income - debt);
  const estimatedLivingCost = Math.max(income * 0.35, debt + 1);
  const emergencyRunwayMonths = round2(savings / estimatedLivingCost);
  const savingsRatePercent = round2(
    Math.max(0, Math.min(100, (disposableIncome / income) * 100)),
  );
  const ageYears = calculateAgeYears(profile.dateOfBirth);

  let score = 680;
  if (dtiPercent <= 15) score += 95;
  else if (dtiPercent <= 28) score += 55;
  else if (dtiPercent <= 40) score += 10;
  else score -= Math.min(120, Math.round((dtiPercent - 40) * 3));

  if (emergencyRunwayMonths >= 6) score += 55;
  else if (emergencyRunwayMonths >= 3) score += 25;
  else if (emergencyRunwayMonths < 1) score -= 35;

  if (profile.employmentType === 'SALARIED') score += 25;
  else if (profile.employmentType === 'SELF_EMPLOYED') score += 10;
  else if (profile.employmentType === 'CONTRACTOR') score += 5;
  else if (profile.employmentType === 'STUDENT') score -= 15;

  const annualIncome = income * 12;
  const loanToAnnualIncome = profile.requestedLoanAmount / Math.max(1, annualIncome);
  if (loanToAnnualIncome <= 0.5) score += 20;
  else if (loanToAnnualIncome > 2.5) score -= 45;

  if (profile.dependentsCount >= 3) score -= 15;

  const localCreditScore = Math.max(320, Math.min(850, Math.round(score)));

  let localRiskGrade = 'FAIR';
  if (localCreditScore >= 760) localRiskGrade = 'EXCELLENT';
  else if (localCreditScore >= 690) localRiskGrade = 'GOOD';
  else if (localCreditScore >= 600) localRiskGrade = 'FAIR';
  else localRiskGrade = 'HIGH_RISK';

  return {
    dtiPercent,
    savingsRatePercent,
    disposableIncome,
    emergencyRunwayMonths,
    ageYears,
    localCreditScore,
    localRiskGrade,
    redactedNotesPreview: redactDetectedPii(profile.rawExpenseNotes || ''),
  };
}

export function bucketIncome(monthlyIncome, currency) {
  const usdMonthly = monthlyIncome * (CURRENCY_TO_USD_FACTOR[currency] ?? 1);
  if (usdMonthly < 2000) return 'BAND_UNDER_2K';
  if (usdMonthly < 5000) return 'BAND_2K_5K';
  if (usdMonthly < 10000) return 'BAND_5K_10K';
  return 'BAND_10K_PLUS';
}

export function bucketDti(dtiPercent) {
  if (dtiPercent < 15) return 'LOW_UNDER_15';
  if (dtiPercent < 30) return 'MODERATE_15_30';
  if (dtiPercent < 45) return 'ELEVATED_30_45';
  return 'HIGH_OVER_45';
}

export function bucketUtilization(emergencyRunwayMonths) {
  if (emergencyRunwayMonths >= 6) return 'RESERVE_STRONG';
  if (emergencyRunwayMonths >= 2.5) return 'RESERVE_ADEQUATE';
  return 'RESERVE_THIN';
}

export function bucketAge(ageYears) {
  if (ageYears <= 25) return '18_25';
  if (ageYears <= 35) return '26_35';
  if (ageYears <= 50) return '36_50';
  return '51_PLUS';
}

export function bucketLoanAmount(amount, currency) {
  const usdAmount = amount * (CURRENCY_TO_USD_FACTOR[currency] ?? 1);
  if (usdAmount < 5000) return 'MICRO_UNDER_5K';
  if (usdAmount < 25000) return 'STANDARD_5K_25K';
  if (usdAmount < 100000) return 'MAJOR_25K_100K';
  return 'JUMBO_100K_PLUS';
}

/**
 * Creates a cryptographically random ephemeral per-session salt.
 */
export function createEphemeralSalt() {
  const bytes = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * Generates an ephemeral, non-reversible SHA-256 digest from sensitive identity attributes.
 */
export async function generateSessionDigest(profile, salt = 'datashadow-ephemeral-v1') {
  const input = `${salt}:${profile.governmentId}:${profile.fullName}:${profile.regionCode}`;
  const bytes = new TextEncoder().encode(input);
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const hashBuffer = await subtle.digest('SHA-256', bytes);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    return `sha256:${hex.slice(0, 24)}`;
  }

  let acc = 0x811c9dc5;
  for (const byte of bytes) {
    acc ^= byte;
    acc = Math.imul(acc, 0x01000193);
  }
  return `fnv1a:${(acc >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Transforms a raw user profile into a strictly minimized, bucketed wire payload.
 */
export async function minimizePayload(profile, metrics, privacyMode, sessionSalt) {
  const sessionDigest = await generateSessionDigest(profile, sessionSalt);

  return {
    schemaVersion: '1.0',
    sessionDigest,
    timestamp: new Date().toISOString(),
    privacyMode,
    incomeBand: bucketIncome(profile.exactMonthlyIncome, profile.currency),
    dtiBucket: bucketDti(metrics.dtiPercent),
    utilizationTier: bucketUtilization(metrics.emergencyRunwayMonths),
    ageBracket: bucketAge(metrics.ageYears),
    loanBracket: bucketLoanAmount(profile.requestedLoanAmount, profile.currency),
    loanTenureMonths: profile.loanTenureMonths,
    employmentType: profile.employmentType,
    dependentsCount: profile.dependentsCount,
    currency: profile.currency,
    regionCode: profile.regionCode,
  };
}

function inspectObjectForViolations(value, path, violations, enforceAllowlist) {
  if (value === null || value === undefined) {
    return;
  }

  if (typeof value === 'string') {
    if (path === 'sessionDigest' && SESSION_DIGEST_REGEX.test(value)) {
      return;
    }
    const matches = scanArbitraryText(value);
    for (const m of matches) {
      violations.push(
        `Pattern violation at "${path}": detected ${m.label} (${m.rule}, sample ${m.redactedSample}).`,
      );
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      inspectObjectForViolations(item, `${path}[${index}]`, violations, false),
    );
    return;
  }

  if (typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      const childPath = path ? `${path}.${key}` : key;
      if (FORBIDDEN_RAW_KEYS.has(key)) {
        violations.push(`Forbidden raw PII/sensitive key "${childPath}" detected.`);
      } else if (enforceAllowlist && !ALLOWED_OUTBOUND_KEYS.has(key)) {
        violations.push(`Unapproved outbound key "${childPath}" blocked by strict schema allowlist.`);
      }
      inspectObjectForViolations(child, childPath, violations, false);
    }
  }
}

/**
 * Outbound Wire Firewall: guarantees zero CRITICAL_PII or raw SENSITIVE fields
 * or embedded regex PII exist before any network transmission.
 */
export function assertMinimizedPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ZeroTrustFirewallError('Outbound firewall blocked non-object payload.', [
      'Payload must be a JSON object matching MinimizedPayload schema.',
    ]);
  }

  const violations = [];
  inspectObjectForViolations(payload, '', violations, true);

  if (payload.schemaVersion !== '1.0') {
    violations.push('Missing or invalid schemaVersion (expected "1.0").');
  }
  if (typeof payload.sessionDigest !== 'string' || payload.sessionDigest.length < 8) {
    violations.push('Missing pseudonymous sessionDigest.');
  }

  if (violations.length > 0) {
    throw new ZeroTrustFirewallError(
      `Zero-Trust Firewall blocked outbound transmission (${violations.length} violation${violations.length === 1 ? '' : 's'}).`,
      violations,
    );
  }
}

export function computeMinimizationStats(raw, minimized) {
  const rawJson = JSON.stringify(raw);
  const outboundJson = JSON.stringify(minimized);
  const rawBytes = new TextEncoder().encode(rawJson).length;
  const outboundBytes = new TextEncoder().encode(outboundJson).length;

  const rawKeys = Object.keys(raw);
  const outboundKeys = Object.keys(minimized);
  const strippedFieldNames = rawKeys.filter((k) => !(k in minimized));

  const reductionPercent =
    rawBytes > 0 ? Math.max(0, Math.round(((rawBytes - outboundBytes) / rawBytes) * 100)) : 0;

  return {
    rawBytes,
    outboundBytes,
    fieldsRawCount: rawKeys.length,
    fieldsOutboundCount: outboundKeys.length,
    fieldsStrippedCount: strippedFieldNames.length,
    reductionPercent,
    strippedFieldNames,
  };
}
