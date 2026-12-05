function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Standard amortizing EMI formula evaluated strictly in browser memory
 * using raw loan amount + server-supplied generic APR midpoint.
 */
export function calculateExactEmi(principal, annualAprPercent, tenureMonths) {
  const p = Math.max(0, principal);
  const n = Math.max(1, tenureMonths);
  const monthlyRate = annualAprPercent / 100 / 12;

  if (monthlyRate === 0) {
    return round2(p / n);
  }
  const factor = Math.pow(1 + monthlyRate, n);
  return round2((p * monthlyRate * factor) / (factor - 1));
}

/**
 * Merges non-PII remote policy/benchmark vectors with local raw user state
 * to produce a fully personalized financial plan without ever exposing raw PII.
 */
export function reconstructResult(profile, localMetrics, serverResponse, evaluationSource) {
  const midApr = round2((serverResponse.aprRange.min + serverResponse.aprRange.max) / 2);
  const exactEstimatedMonthlyEmi = calculateExactEmi(
    profile.requestedLoanAmount,
    midApr,
    profile.loanTenureMonths,
  );
  const exactTotalInterest = round2(
    Math.max(0, exactEstimatedMonthlyEmi * profile.loanTenureMonths - profile.requestedLoanAmount),
  );
  const exactPostLoanDisposable = round2(localMetrics.disposableIncome - exactEstimatedMonthlyEmi);

  const targetMaxDebt = profile.exactMonthlyIncome * 0.25;
  const debtReductionTargetAmount = round2(Math.max(0, profile.exactMonthlyDebt - targetMaxDebt));

  const firstName = profile.fullName.trim().split(/\s+/)[0] || 'Applicant';
  const applicantGreeting = `Zero-Trust Financial Plan for ${firstName}`;

  const recommendations = [];
  if (debtReductionTargetAmount > 0) {
    recommendations.push(
      `Reducing monthly debt obligations by ${profile.currency} ${debtReductionTargetAmount.toLocaleString()} brings your DTI down to 25%, unlocking PRIME_PLUS pricing.`,
    );
  } else {
    recommendations.push(
      `Your exact DTI (${localMetrics.dtiPercent}%) is already within healthy underwriting bounds (${serverResponse.peerPercentile}th peer percentile).`,
    );
  }

  if (exactPostLoanDisposable < profile.exactMonthlyIncome * 0.15) {
    recommendations.push(
      `Extending tenure beyond ${profile.loanTenureMonths} months would protect post-loan disposable cashflow (${profile.currency} ${exactPostLoanDisposable.toLocaleString()}/mo).`,
    );
  } else {
    recommendations.push(
      `Post-loan monthly buffer remains healthy at ${profile.currency} ${exactPostLoanDisposable.toLocaleString()}/mo after an estimated EMI of ${profile.currency} ${exactEstimatedMonthlyEmi.toLocaleString()}.`,
    );
  }

  if (localMetrics.emergencyRunwayMonths < 3) {
    const targetSavings = Math.round(profile.exactMonthlyIncome * 3 - profile.exactSavingsBalance);
    if (targetSavings > 0) {
      recommendations.push(
        `Build an additional ${profile.currency} ${targetSavings.toLocaleString()} in emergency reserves before taking on new fixed credit.`,
      );
    }
  } else {
    recommendations.push(
      `Emergency reserve runway of ${localMetrics.emergencyRunwayMonths} months strengthens your local credit readiness (${localMetrics.localCreditScore}/850).`,
    );
  }

  return {
    applicantGreeting,
    evaluationSource,
    policyTier: serverResponse.policyTier,
    localCreditScore: localMetrics.localCreditScore,
    localRiskGrade: localMetrics.localRiskGrade,
    exactEstimatedMonthlyEmi,
    exactTotalInterest,
    exactDisposableIncome: localMetrics.disposableIncome,
    exactPostLoanDisposable,
    exactDtiPercent: localMetrics.dtiPercent,
    exactSavingsRatePercent: localMetrics.savingsRatePercent,
    aprRange: serverResponse.aprRange,
    midApr,
    peerPercentile: serverResponse.peerPercentile,
    approvalLikelihood: serverResponse.approvalLikelihood,
    debtReductionTargetAmount,
    currency: profile.currency,
    macroRiskFlags: serverResponse.macroRiskFlags,
    recommendations,
    reconstructedAt: new Date().toISOString(),
  };
}
