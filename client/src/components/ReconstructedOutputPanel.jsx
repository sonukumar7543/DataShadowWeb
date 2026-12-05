import { useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  Layers,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';

function formatMoney(currency, amount) {
  return `${currency} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

const TIER_LABELS = {
  PRIME_PLUS: 'Best Tier (Prime+)',
  PRIME: 'Strong Tier (Prime)',
  NEAR_PRIME: 'Standard Tier (Near-Prime)',
  SUBPRIME_REVIEW: 'Needs Review',
};

const BAND_LABELS = {
  LOW_UNDER_15: 'Low Debt (<15%)',
  MODERATE_15_30: 'Moderate Debt (15–30%)',
  ELEVATED_30_45: 'High Debt (30–45%)',
  HIGH_OVER_45: 'Very High Debt (>45%)',
};

export function ReconstructedOutputPanel({
  report,
  serverEvaluation,
  minimizedPayload,
  auditLog,
  onRefreshAudit,
  onClearAudit,
}) {
  const [activeTab, setActiveTab] = useState('RECONSTRUCTED');

  return (
    <section className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/65 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-emerald-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              3. Your Loan Plan &amp; Server Proof
            </h2>
            <p className="text-[11px] text-slate-400">
              Personalized locally — verify zero private data on server
            </p>
          </div>
        </div>

        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('RECONSTRUCTED')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              activeTab === 'RECONSTRUCTED'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            My Loan Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('AUDIT')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              activeTab === 'AUDIT'
                ? 'bg-sky-500/20 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            What Server Saw
            <span className="rounded bg-slate-800 px-1.5 font-mono text-[10px] text-slate-200">
              {auditLog.length}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'RECONSTRUCTED' ? (
        <div className="space-y-4 p-4">
          {!report ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
              Click <strong>Check My Plan</strong> to build your private loan plan.
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-slate-950 to-slate-950 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-sm font-bold text-slate-100">
                      {report.applicantGreeting}
                    </h3>
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                      report.evaluationSource === 'REMOTE_ZERO_PII'
                        ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {report.evaluationSource === 'REMOTE_ZERO_PII'
                      ? 'Live Safe Rates'
                      : 'Offline Cached Rules'}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  Your name and exact loan amount were combined{' '}
                  <strong className="text-emerald-300">only inside your browser</strong> using
                  general interest rates from the server.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                  <div className="text-[11px] text-slate-400">Interest Rate Tier</div>
                  <div className="mt-1 text-sm font-bold text-sky-300">
                    {TIER_LABELS[report.policyTier] ?? report.policyTier}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Rate: {report.aprRange.min}% – {report.aprRange.max}% (avg {report.midApr}%)
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                  <div className="text-[11px] text-slate-400">Your Device Score</div>
                  <div className="mt-1 text-sm font-bold text-emerald-300">
                    {report.localCreditScore}/850 ({report.localRiskGrade})
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Better than {report.peerPercentile}% of peers
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">
                    Your Monthly Payment Summary
                  </span>
                  <span className="text-[10px] font-medium text-emerald-300">
                    Calculated on your device
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-900/90 p-2.5">
                    <div className="text-[11px] text-slate-400">Monthly Payment (EMI)</div>
                    <div className="mt-0.5 font-mono font-bold text-slate-100">
                      {formatMoney(report.currency, report.exactEstimatedMonthlyEmi)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 p-2.5">
                    <div className="text-[11px] text-slate-400">Money Left Over / mo</div>
                    <div
                      className={`mt-0.5 font-mono font-bold ${
                        report.exactPostLoanDisposable >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {formatMoney(report.currency, report.exactPostLoanDisposable)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 p-2.5">
                    <div className="text-[11px] text-slate-400">Total Interest Cost</div>
                    <div className="mt-0.5 font-mono font-bold text-slate-100">
                      {formatMoney(report.currency, report.exactTotalInterest)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 p-2.5">
                    <div className="text-[11px] text-slate-400">Debt Goal</div>
                    <div className="mt-0.5 font-mono font-bold text-amber-300">
                      {report.debtReductionTargetAmount > 0
                        ? `Cut ${formatMoney(report.currency, report.debtReductionTargetAmount)}/mo`
                        : 'Already Healthy'}
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 text-[11px] text-slate-300">
                  <span className="text-slate-400">Approval Outlook: </span>
                  {report.approvalLikelihood}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    How You Compare to Others
                  </span>
                  <span className="font-bold text-sky-300">
                    Top {100 - report.peerPercentile}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-300"
                    style={{ width: `${report.peerPercentile}%` }}
                  />
                </div>
                {serverEvaluation && (
                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Typical Interest Rates by Debt Level</span>
                    </div>
                    <div className="space-y-1.5">
                      {serverEvaluation.benchmarkCurve.map((pt) => {
                        const isActiveBand = minimizedPayload?.dtiBucket === pt.band;
                        const widthPct = Math.min(100, Math.round((pt.avgApr / 24) * 100));
                        return (
                          <div key={pt.band} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span
                                className={
                                  isActiveBand
                                    ? 'font-bold text-emerald-300'
                                    : 'text-slate-400'
                                }
                              >
                                {BAND_LABELS[pt.band] ?? pt.band} {isActiveBand ? '← YOU' : ''}
                              </span>
                              <span
                                className={
                                  isActiveBand ? 'font-bold text-emerald-300' : 'text-slate-300'
                                }
                              >
                                {pt.avgApr}% avg
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                              <div
                                className={`h-full rounded-full ${
                                  isActiveBand ? 'bg-emerald-400' : 'bg-sky-500/50'
                                }`}
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-400" />
                  Recommended Next Steps
                </div>
                <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-300">
                  {report.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
                {report.macroRiskFlags.length > 0 && (
                  <div className="border-t border-slate-800 pt-2">
                    <div className="mb-1 text-[10px] font-semibold uppercase text-slate-400">
                      Regional &amp; General Notes
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {report.macroRiskFlags.map((flag, i) => (
                        <span
                          key={i}
                          className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200"
                        >
                          {flag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-sky-950/20 p-3">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-sky-400" />
              <div>
                <div className="text-xs font-semibold text-slate-100">
                  Live Proof: Everything the Server Received
                </div>
                <div className="text-[11px] text-slate-400">
                  Notice your name, ID, email, and exact salary are completely missing here.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRefreshAudit}
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
              >
                <RefreshCw className="h-3 w-3" />
                Refresh
              </button>
              <button
                type="button"
                onClick={onClearAudit}
                className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            </div>
          </div>

          {auditLog.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
              No server logs yet. Click <strong>Check My Plan</strong> while <strong>Online</strong>{' '}
              to see the exact anonymous summary received by the server.
            </div>
          ) : (
            <div className="max-h-[600px] space-y-2.5 overflow-y-auto pr-1">
              {auditLog.map((entry) => {
                const passed = entry.firewallStatus === 'PASSED_ZERO_PII';
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-3 ${
                      passed
                        ? 'border-emerald-500/25 bg-slate-950/80'
                        : 'border-rose-500/35 bg-rose-950/20'
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck
                          className={`h-3.5 w-3.5 ${
                            passed ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        />
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            passed
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {passed ? 'SAFE — NO PRIVATE DATA' : 'BLOCKED — PRIVATE DATA REJECTED'}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {entry.payloadBytes}B
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-500">
                        {new Date(entry.receivedAt).toLocaleTimeString()}
                      </span>
                    </div>

                    {entry.rejectionReasons && entry.rejectionReasons.length > 0 && (
                      <ul className="mb-2 space-y-0.5 text-[10px] text-rose-300">
                        {entry.rejectionReasons.slice(0, 4).map((reason, idx) => (
                          <li key={idx}>• {reason}</li>
                        ))}
                      </ul>
                    )}

                    <pre className="max-h-40 overflow-auto rounded-lg border border-slate-800 bg-slate-900/90 p-2 font-mono text-[10px] text-slate-300">
                      {JSON.stringify(entry.payload, null, 2)}
                    </pre>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
