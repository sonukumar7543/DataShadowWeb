const SENSITIVITY_RANK = {
  PUBLIC: 0,
  DERIVABLE: 1,
  SENSITIVE: 2,
  CRITICAL_PII: 3,
};

export const PROFILE_SCHEMA_SENSITIVITY = {
  fullName: {
    level: 'CRITICAL_PII',
    reason: 'Direct personal identifier; must never leave the browser.',
  },
  governmentId: {
    level: 'CRITICAL_PII',
    reason: 'National ID (PAN/SSN/Aadhaar); strictly confined to local vault & SHA-256 digest.',
  },
  email: {
    level: 'CRITICAL_PII',
    reason: 'Direct contact identifier; blocked from remote telemetry and evaluation.',
  },
  phone: {
    level: 'CRITICAL_PII',
    reason: 'Direct telephone identifier; never transmitted over the wire.',
  },
  exactAddress: {
    level: 'CRITICAL_PII',
    reason: 'Precise residential location; stripped before network serialization.',
  },
  dateOfBirth: {
    level: 'SENSITIVE',
    reason: 'Exact birth date; converted locally to a coarse age bracket.',
  },
  exactMonthlyIncome: {
    level: 'SENSITIVE',
    reason: 'Exact salary figure; computed locally into DTI and coarse income bands.',
  },
  exactMonthlyDebt: {
    level: 'SENSITIVE',
    reason: 'Exact debt obligations; converted locally into DTI buckets.',
  },
  exactSavingsBalance: {
    level: 'SENSITIVE',
    reason: 'Exact liquid net worth; generalized locally into reserve tier.',
  },
  rawExpenseNotes: {
    level: 'SENSITIVE',
    reason: 'Unstructured notes may leak account numbers, names, or exact figures.',
  },
  requestedLoanAmount: {
    level: 'DERIVABLE',
    reason: 'Loan request amount; generalized into a loan bracket before transmission.',
  },
  loanTenureMonths: {
    level: 'DERIVABLE',
    reason: 'Non-identifying term parameter safe for remote policy matching.',
  },
  employmentType: {
    level: 'DERIVABLE',
    reason: 'Coarse employment category used by macro underwriting rules.',
  },
  dependentsCount: {
    level: 'DERIVABLE',
    reason: 'Coarse household count without identities.',
  },
  currency: {
    level: 'PUBLIC',
    reason: 'Public currency code required for policy table lookup.',
  },
  regionCode: {
    level: 'PUBLIC',
    reason: 'Coarse macro region code for regional benchmark curves.',
  },
};

const PII_PATTERN_RULES = [
  {
    rule: 'EMAIL_PATTERN',
    label: 'Email Address',
    severity: 'CRITICAL_PII',
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    rule: 'SSN_PATTERN',
    label: 'US SSN Pattern',
    severity: 'CRITICAL_PII',
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
  {
    rule: 'PAN_PATTERN',
    label: 'Indian PAN ID',
    severity: 'CRITICAL_PII',
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  },
  {
    rule: 'AADHAAR_OR_12DIGIT_ID',
    label: '12-Digit National ID / Aadhaar',
    severity: 'CRITICAL_PII',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  },
  {
    rule: 'PHONE_OR_10DIGIT_ID',
    label: 'Phone / 10-Digit Identifier',
    severity: 'CRITICAL_PII',
    regex: /(?<![A-Za-z0-9])(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g,
  },
  {
    rule: 'CURRENCY_AMOUNT',
    label: 'Explicit Monetary Figure',
    severity: 'SENSITIVE',
    regex: /(?:USD|INR|EUR|\$|₹|€)\s?\d[\d,]*(?:\.\d{1,2})?/gi,
  },
];

function maskSample(raw) {
  const trimmed = raw.trim();
  if (trimmed.length <= 4) {
    return '****';
  }
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
}

/**
 * Scans arbitrary text for unannotated PII and sensitive financial literals.
 */
export function scanArbitraryText(text) {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const matches = [];
  const seen = new Set();

  for (const pattern of PII_PATTERN_RULES) {
    pattern.regex.lastIndex = 0;
    let found;
    while ((found = pattern.regex.exec(text)) !== null) {
      const token = found[0];
      const dedupeKey = `${pattern.rule}:${token}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        matches.push({
          rule: pattern.rule,
          label: pattern.label,
          severity: pattern.severity,
          redactedSample: maskSample(token),
        });
      }
    }
  }

  return matches;
}

/**
 * Replaces detected PII tokens inside free-text fields with safe placeholders.
 */
export function redactDetectedPii(text) {
  let result = text;
  for (const pattern of PII_PATTERN_RULES) {
    pattern.regex.lastIndex = 0;
    result = result.replace(pattern.regex, `[REDACTED:${pattern.rule}]`);
  }
  return result;
}

export function maxSensitivity(a, b) {
  return SENSITIVITY_RANK[a] >= SENSITIVITY_RANK[b] ? a : b;
}

/**
 * Classifies every field in a user profile using static schema rules combined
 * with live regex PII scanning on string fields.
 */
export function classifyProfile(profile) {
  const classified = {};

  Object.keys(PROFILE_SCHEMA_SENSITIVITY).forEach((field) => {
    const schemaEntry = PROFILE_SCHEMA_SENSITIVITY[field];
    const value = profile[field];
    const detectedPatterns = typeof value === 'string' ? scanArbitraryText(value) : [];

    let effectiveSensitivity = schemaEntry.level;
    for (const match of detectedPatterns) {
      effectiveSensitivity = maxSensitivity(effectiveSensitivity, match.severity);
    }

    const escalated =
      SENSITIVITY_RANK[effectiveSensitivity] > SENSITIVITY_RANK[schemaEntry.level];

    let reason = schemaEntry.reason;
    if (escalated && detectedPatterns.length > 0) {
      const labels = Array.from(new Set(detectedPatterns.map((m) => m.label))).join(', ');
      reason = `Auto-escalated to ${effectiveSensitivity} after detecting ${labels} in text.`;
    } else if (field === 'rawExpenseNotes' && detectedPatterns.length > 0) {
      const labels = Array.from(new Set(detectedPatterns.map((m) => m.label))).join(', ');
      reason = `${schemaEntry.reason} Live scanner flagged: ${labels}.`;
    }

    classified[field] = {
      field,
      baseSensitivity: schemaEntry.level,
      effectiveSensitivity,
      escalated,
      reason,
      detectedPatterns,
    };
  });

  return classified;
}
