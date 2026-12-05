export const COMPUTATION_GRAPH = [
  {
    id: 'pii_redaction_and_digest',
    label: 'PII Redaction & Ephemeral Digest',
    description:
      'Hashes government ID & name locally into an ephemeral SHA-256 session digest and redacts free-text notes.',
    inputFields: ['fullName', 'governmentId', 'email', 'phone', 'exactAddress', 'rawExpenseNotes'],
    requiresNetwork: false,
  },
  {
    id: 'financial_ratios',
    label: 'Personal Financial Ratios',
    description:
      'Computes exact DTI %, savings rate, emergency runway, and monthly disposable income inside browser memory.',
    inputFields: ['exactMonthlyIncome', 'exactMonthlyDebt', 'exactSavingsBalance', 'dateOfBirth'],
    requiresNetwork: false,
  },
  {
    id: 'local_baseline_score',
    label: 'Local Credit Readiness Score',
    description:
      'Evaluates baseline credit readiness score and risk grade locally; doubles as zero-network fallback.',
    inputFields: [
      'exactMonthlyIncome',
      'exactMonthlyDebt',
      'exactSavingsBalance',
      'requestedLoanAmount',
      'loanTenureMonths',
      'employmentType',
      'dependentsCount',
    ],
    requiresNetwork: false,
  },
  {
    id: 'feature_bucketing',
    label: 'Privacy-Preserving Feature Bucketing',
    description:
      'Transforms exact income, debt, savings, age, and loan request into coarse bands and strips all raw keys.',
    inputFields: [
      'dateOfBirth',
      'exactMonthlyIncome',
      'exactMonthlyDebt',
      'exactSavingsBalance',
      'requestedLoanAmount',
      'loanTenureMonths',
      'employmentType',
      'dependentsCount',
      'currency',
      'regionCode',
    ],
    requiresNetwork: false,
  },
  {
    id: 'macro_benchmark_and_policy_tier',
    label: 'Macro Policy Tier & Peer Benchmark',
    description:
      'Queries remote zero-PII underwriting policy tables and peer percentile curves using only minimized buckets.',
    inputFields: [
      'requestedLoanAmount',
      'loanTenureMonths',
      'employmentType',
      'dependentsCount',
      'currency',
      'regionCode',
    ],
    requiresNetwork: true,
  },
];

const OUTBOUND_MINIMIZED_FIELDS = [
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
];

const RESTRICTED_PAYLOAD_THRESHOLD_BYTES = 520;

function collectSensitivities(classified, fields) {
  const unique = new Set();
  for (const field of fields) {
    unique.add(classified[field].effectiveSensitivity);
  }
  return Array.from(unique);
}

/**
 * Classifies each computation task in the DAG and emits deterministic routing decisions
 * based on data sensitivity, active privacyMode, and current connectivity.
 */
export function planExecution(
  classified,
  privacyMode,
  connectivity,
  estimatedPayloadBytes = 420,
) {
  return COMPUTATION_GRAPH.map((task) => {
    const inputSensitivities = collectSensitivities(classified, task.inputFields);

    if (!task.requiresNetwork || task.id !== 'macro_benchmark_and_policy_tier') {
      const blockedFields = task.inputFields.filter((field) => {
        const lvl = classified[field].effectiveSensitivity;
        return lvl === 'CRITICAL_PII' || lvl === 'SENSITIVE';
      });

      let reason =
        'Runs strictly in browser memory so raw personal and financial data never crosses the network.';
      if (task.id === 'pii_redaction_and_digest') {
        reason =
          'Touches CRITICAL_PII fields; zero-trust policy mandates local SHA-256 digesting and redaction.';
      } else if (task.id === 'financial_ratios') {
        reason =
          'Computes exact DTI, savings rate, and disposable cashflow locally from SENSITIVE inputs.';
      } else if (task.id === 'local_baseline_score') {
        reason =
          connectivity === 'OFFLINE'
            ? 'Connectivity is OFFLINE; local baseline engine provides immediate uninterrupted scoring.'
            : 'Executes locally as primary risk signal and offline-resilient fallback.';
      } else if (task.id === 'feature_bucketing') {
        reason =
          'Coarsens exact numbers into privacy-preserving bands before the outbound wire firewall.';
      }

      return {
        taskId: task.id,
        label: task.label,
        description: task.description,
        target: 'LOCAL_ONLY',
        reason,
        inputSensitivities,
        allowedOutboundFields: [],
        blockedFields,
      };
    }

    const blockedFields = Object.keys(classified).filter((field) => {
      const lvl = classified[field].effectiveSensitivity;
      return lvl === 'CRITICAL_PII' || lvl === 'SENSITIVE';
    });

    if (connectivity === 'OFFLINE') {
      return {
        taskId: task.id,
        label: task.label,
        description: task.description,
        target: 'OFFLINE_DEFERRED',
        reason:
          'Device is OFFLINE. Using cached IndexedDB policy bundle locally and queuing minimized payload for sync.',
        inputSensitivities,
        allowedOutboundFields: OUTBOUND_MINIMIZED_FIELDS,
        blockedFields,
        estimatedPayloadBytes,
      };
    }

    if (connectivity === 'RESTRICTED') {
      if (
        privacyMode === 'STRICT_ZERO_TRUST' ||
        estimatedPayloadBytes > RESTRICTED_PAYLOAD_THRESHOLD_BYTES
      ) {
        return {
          taskId: task.id,
          label: task.label,
          description: task.description,
          target: 'OFFLINE_DEFERRED',
          reason:
            privacyMode === 'STRICT_ZERO_TRUST'
              ? 'RESTRICTED bandwidth under STRICT_ZERO_TRUST: deferring remote sync to IndexedDB queue and serving from cached policy bundle.'
              : `RESTRICTED bandwidth and payload (${estimatedPayloadBytes}B) exceeds ${RESTRICTED_PAYLOAD_THRESHOLD_BYTES}B threshold: deferring sync.`,
          inputSensitivities,
          allowedOutboundFields: OUTBOUND_MINIMIZED_FIELDS,
          blockedFields,
          estimatedPayloadBytes,
        };
      }

      return {
        taskId: task.id,
        label: task.label,
        description: task.description,
        target: 'TRANSFORM_THEN_REMOTE',
        reason: `BALANCED mode under RESTRICTED connectivity with compact payload (${estimatedPayloadBytes}B <= ${RESTRICTED_PAYLOAD_THRESHOLD_BYTES}B): sending minimized buckets.`,
        inputSensitivities,
        allowedOutboundFields: OUTBOUND_MINIMIZED_FIELDS,
        blockedFields,
        estimatedPayloadBytes,
      };
    }

    return {
      taskId: task.id,
      label: task.label,
      description: task.description,
      target: 'TRANSFORM_THEN_REMOTE',
      reason:
        privacyMode === 'STRICT_ZERO_TRUST'
          ? 'ONLINE + STRICT_ZERO_TRUST: strips all CRITICAL_PII/SENSITIVE fields and transmits only derived buckets after firewall check.'
          : 'ONLINE + BALANCED: transmits minimized derived feature buckets for live macro policy & peer benchmarking.',
      inputSensitivities,
      allowedOutboundFields: OUTBOUND_MINIMIZED_FIELDS,
      blockedFields,
      estimatedPayloadBytes,
    };
  });
}
