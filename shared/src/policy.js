export const DEFAULT_POLICY_BUNDLE = {
  version: '2026.05-zt1',
  updatedAt: '2026-05-01T00:00:00.000Z',
  baseRatesByTier: {
    PRIME_PLUS: {
      minApr: 6.4,
      maxApr: 8.2,
      approvalLikelihood: 'Very High (94% benchmark approval)',
    },
    PRIME: {
      minApr: 8.5,
      maxApr: 11.4,
      approvalLikelihood: 'High (81% benchmark approval)',
    },
    NEAR_PRIME: {
      minApr: 11.9,
      maxApr: 16.5,
      approvalLikelihood: 'Moderate (58% benchmark approval)',
    },
    SUBPRIME_REVIEW: {
      minApr: 17.2,
      maxApr: 23.8,
      approvalLikelihood: 'Manual Underwriting Recommended (34% auto-approval)',
    },
  },
  peerPercentileCurve: [
    { bucketKey: 'LOW_UNDER_15', percentile: 88 },
    { bucketKey: 'MODERATE_15_30', percentile: 69 },
    { bucketKey: 'ELEVATED_30_45', percentile: 42 },
    { bucketKey: 'HIGH_OVER_45', percentile: 19 },
  ],
  regionalMacroRiskFlags: {
    'US-CA': ['High regional cost-of-living index (+0.4% buffer)'],
    'US-NY': ['Elevated metro housing-to-income benchmark'],
    'IN-KA': ['RBI retail unsecured exposure monitoring active'],
    'IN-MH': ['Metro liquidity reserve benchmark: 3+ months recommended'],
    'EU-DE': ['Strict EU consumer DTI ceiling guidelines applied'],
  },
  benchmarkCurve: [
    { band: 'LOW_UNDER_15', avgApr: 7.4 },
    { band: 'MODERATE_15_30', avgApr: 10.2 },
    { band: 'ELEVATED_30_45', avgApr: 14.4 },
    { band: 'HIGH_OVER_45', avgApr: 20.1 },
  ],
};

/**
 * Evaluates minimized buckets strictly against generic policy tables.
 * Used identically by the Zero-PII Server and the browser's Offline Cached Policy engine.
 */
export function evaluateMinimizedPolicy(
  payload,
  bundle = DEFAULT_POLICY_BUNDLE,
  evaluationId = 'eval-local-cache',
) {
  let points = 50;

  if (payload.dtiBucket === 'LOW_UNDER_15') points += 30;
  else if (payload.dtiBucket === 'MODERATE_15_30') points += 15;
  else if (payload.dtiBucket === 'ELEVATED_30_45') points -= 10;
  else points -= 28;

  if (payload.utilizationTier === 'RESERVE_STRONG') points += 20;
  else if (payload.utilizationTier === 'RESERVE_ADEQUATE') points += 8;
  else points -= 14;

  if (payload.incomeBand === 'BAND_10K_PLUS') points += 12;
  else if (payload.incomeBand === 'BAND_5K_10K') points += 6;
  else if (payload.incomeBand === 'BAND_UNDER_2K') points -= 8;

  if (payload.employmentType === 'SALARIED') points += 8;
  else if (payload.employmentType === 'STUDENT') points -= 6;

  if (payload.loanBracket === 'JUMBO_100K_PLUS' && payload.dtiBucket !== 'LOW_UNDER_15') {
    points -= 8;
  }

  let policyTier = 'NEAR_PRIME';
  if (points >= 88) policyTier = 'PRIME_PLUS';
  else if (points >= 64) policyTier = 'PRIME';
  else if (points >= 40) policyTier = 'NEAR_PRIME';
  else policyTier = 'SUBPRIME_REVIEW';

  const rule = bundle.baseRatesByTier[policyTier];
  const basePercentile =
    bundle.peerPercentileCurve.find((c) => c.bucketKey === payload.dtiBucket)?.percentile ?? 50;
  const reserveAdj =
    payload.utilizationTier === 'RESERVE_STRONG'
      ? 7
      : payload.utilizationTier === 'RESERVE_THIN'
        ? -8
        : 0;
  const peerPercentile = Math.max(5, Math.min(99, basePercentile + reserveAdj));

  const regionalFlags = bundle.regionalMacroRiskFlags[payload.regionCode] ?? [
    'Standard regional macro risk baseline applied',
  ];

  const macroRiskFlags = [...regionalFlags];
  if (payload.dtiBucket === 'HIGH_OVER_45') {
    macroRiskFlags.push('High DTI bucket (>45%) triggers debt-consolidation advisory');
  }
  if (payload.utilizationTier === 'RESERVE_THIN') {
    macroRiskFlags.push('Thin liquidity buffer (<2.5 months)');
  }

  return {
    evaluationId,
    policyVersion: bundle.version,
    processedAt: new Date().toISOString(),
    policyTier,
    aprRange: { min: rule.minApr, max: rule.maxApr },
    peerPercentile,
    approvalLikelihood: rule.approvalLikelihood,
    macroRiskFlags,
    benchmarkCurve: bundle.benchmarkCurve,
    zeroPiiVerified: true,
  };
}
