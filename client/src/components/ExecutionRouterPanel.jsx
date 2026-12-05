import { useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Cpu,
  HardDriveDownload,
  Lock,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';

const TARGET_BADGE = {
  LOCAL_ONLY: {
    label: 'Runs on Your Device',
    style: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  TRANSFORM_THEN_REMOTE: {
    label: 'Safe Summary to Server',
    style: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  },
  REMOTE_ONLY: {
    label: 'Server Only',
    style: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  },
  OFFLINE_DEFERRED: {
    label: 'Saved Offline for Later',
    style: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
};

const FRIENDLY_LABELS = {
  BAND_UNDER_2K: 'Under $2,000 / mo',
  BAND_2K_5K: '$2,000 – $5,000 / mo',
  BAND_5K_10K: '$5,000 – $10,000 / mo',
  BAND_10K_PLUS: '$10,000+ / mo',
  LOW_UNDER_15: 'Low (under 15% of income)',
  MODERATE_15_30: 'Moderate (15% – 30%)',
  ELEVATED_30_45: 'High (30% – 45%)',
  HIGH_OVER_45: 'Very High (over 45%)',
  RESERVE_STRONG: 'Strong (6+ months saved)',
  RESERVE_ADEQUATE: 'Okay (2.5 – 6 months saved)',
  RESERVE_THIN: 'Low (under 2.5 months)',
  '18_25': '18 – 25 yrs',
  '26_35': '26 – 35 yrs',
  '36_50': '36 – 50 yrs',
  '51_PLUS': '51+ yrs',
  MICRO_UNDER_5K: 'Small (under $5k)',
  STANDARD_5K_25K: 'Medium ($5k – $25k)',
  MAJOR_25K_100K: 'Large ($25k – $100k)',
  JUMBO_100K_PLUS: 'Very Large ($100k+)',
};

function labelFor(code) {
  return FRIENDLY_LABELS[code] ?? code;
}

export function ExecutionRouterPanel({
  profile,
  localMetrics,
  routingDecisions,
  minimizedPayload,
  minimizationStats,
  firewallTestResult,
  onDismissFirewallTest,
}) {
  const [viewMode, setViewMode] = useState('SIMPLE');

  return (
    <section className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/65 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-sky-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              2. Privacy Filter &amp; What Gets Sent
            </h2>
            <p className="text-[11px] text-slate-400">
              See what stays private vs. the safe ranges sent out
            </p>
          </div>
        </div>
        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('SIMPLE')}
            className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
              viewMode === 'SIMPLE'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Simple View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('JSON')}
            className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
              viewMode === 'JSON'
                ? 'bg-sky-500/20 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Technical JSON
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Local Math Snapshot */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div
            title="Debt divided by monthly income, calculated on your device"
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
          >
            <div className="text-[10px] text-slate-400">Debt vs. Income</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300">
              {localMetrics.dtiPercent}%
            </div>
          </div>
          <div
            title="Credit readiness score (320–850) computed locally"
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
          >
            <div className="text-[10px] text-slate-400">Device Score</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-sky-300">
              {localMetrics.localCreditScore}/850
            </div>
          </div>
          <div
            title="How many months your savings could cover living costs"
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
          >
            <div className="text-[10px] text-slate-400">Savings Buffer</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-amber-300">
              {localMetrics.emergencyRunwayMonths} mo
            </div>
          </div>
          <div
            title="Private profile fields removed before sending"
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
          >
            <div className="text-[10px] text-slate-400">Fields Hidden</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-rose-300">
              {minimizationStats?.fieldsStrippedCount ?? 0} /{' '}
              {minimizationStats?.fieldsRawCount ?? 16}
            </div>
          </div>
        </div>

        {/* Firewall Violation Test Card */}
        {firewallTestResult.status === 'BLOCKED_AS_EXPECTED' && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                <ShieldBan className="h-4 w-4 text-rose-400" />
                Privacy Lock Test Passed: Raw Data Was Blocked!
              </div>
              {onDismissFirewallTest && (
                <button
                  type="button"
                  onClick={onDismissFirewallTest}
                  className="rounded border border-rose-500/40 bg-slate-950/80 px-2 py-0.5 text-[10px] text-rose-200 hover:bg-rose-500/20"
                >
                  Dismiss
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-rose-200/90">
              We tried sending your raw name, email, and salary. Both your browser and our server
              blocked it immediately.
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-rose-500/30 bg-slate-950/70 p-2">
                <div className="mb-1 text-[11px] font-semibold text-rose-300">
                  1. Browser Blocked ({firewallTestResult.clientViolations.length} issues)
                </div>
                <ul className="max-h-20 space-y-0.5 overflow-y-auto text-[10px] text-slate-300">
                  {firewallTestResult.clientViolations.slice(0, 4).map((v, i) => (
                    <li key={i}>• {v}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-rose-500/30 bg-slate-950/70 p-2">
                <div className="mb-1 text-[11px] font-semibold text-rose-300">
                  2. Server Also Blocked (
                  {firewallTestResult.serverStatus
                    ? `HTTP ${firewallTestResult.serverStatus}`
                    : 'Offline'}
                  )
                </div>
                <p className="text-[10px] text-slate-300">{firewallTestResult.serverMessage}</p>
              </div>
            </div>
          </div>
        )}

        {/* Before vs After Comparison */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <ArrowRightLeft className="h-3.5 w-3.5 text-emerald-400" />
              What Stays Private vs. What Gets Sent
            </span>
            {minimizationStats && (
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                {minimizationStats.reductionPercent}% smaller payload
              </span>
            )}
          </div>

          {viewMode === 'SIMPLE' ? (
            <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
              <div className="rounded-xl border border-rose-500/25 bg-slate-950/85 p-3">
                <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-[11px] font-semibold text-rose-300">
                    Kept on Your Device (Never Sent)
                  </span>
                  <Lock className="h-3.5 w-3.5 text-rose-400" />
                </div>
                <ul className="space-y-1 text-[11px] text-slate-300">
                  <li>
                    <span className="text-slate-400">Name:</span> {profile.fullName}
                  </li>
                  <li>
                    <span className="text-slate-400">Govt ID:</span> {profile.governmentId}
                  </li>
                  <li>
                    <span className="text-slate-400">Email &amp; Phone:</span> {profile.email}
                  </li>
                  <li>
                    <span className="text-slate-400">Exact Income:</span> {profile.currency}{' '}
                    {profile.exactMonthlyIncome.toLocaleString()}/mo
                  </li>
                  <li>
                    <span className="text-slate-400">Exact Debt &amp; Savings:</span>{' '}
                    {profile.currency} {profile.exactMonthlyDebt.toLocaleString()} /{' '}
                    {profile.exactSavingsBalance.toLocaleString()}
                  </li>
                  <li>
                    <span className="text-slate-400">Exact Loan Ask:</span> {profile.currency}{' '}
                    {profile.requestedLoanAmount.toLocaleString()}
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-slate-950/85 p-3">
                <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Safe Summary Sent to Server
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-400">0 Private Info</span>
                </div>
                {minimizedPayload ? (
                  <ul className="space-y-1 text-[11px] text-emerald-100/90">
                    <li>
                      <span className="text-slate-400">Income Range:</span>{' '}
                      {labelFor(minimizedPayload.incomeBand)}
                    </li>
                    <li>
                      <span className="text-slate-400">Debt Level:</span>{' '}
                      {labelFor(minimizedPayload.dtiBucket)}
                    </li>
                    <li>
                      <span className="text-slate-400">Savings Buffer:</span>{' '}
                      {labelFor(minimizedPayload.utilizationTier)}
                    </li>
                    <li>
                      <span className="text-slate-400">Age Group:</span>{' '}
                      {labelFor(minimizedPayload.ageBracket)}
                    </li>
                    <li>
                      <span className="text-slate-400">Loan Size:</span>{' '}
                      {labelFor(minimizedPayload.loanBracket)} ({minimizedPayload.loanTenureMonths}{' '}
                      mo)
                    </li>
                    <li>
                      <span className="text-slate-400">Region &amp; ID:</span>{' '}
                      {minimizedPayload.regionCode} · Anonymous hash
                    </li>
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Click Check My Plan to see the safe summary.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
              <div className="rounded-xl border border-rose-500/25 bg-slate-950/90 p-2.5">
                <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-mono text-[10px] font-semibold text-rose-300">
                    RAW LOCAL VAULT (NEVER SENT)
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {minimizationStats?.rawBytes ?? 0} B
                  </span>
                </div>
                <pre className="max-h-56 overflow-auto font-mono text-[10px] leading-relaxed text-rose-200/85">
                  {JSON.stringify(profile, null, 2)}
                </pre>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-slate-950/90 p-2.5">
                <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    MINIMIZED WIRE PAYLOAD (0 PII)
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {minimizationStats?.outboundBytes ?? 0} B
                  </span>
                </div>
                <pre className="max-h-56 overflow-auto font-mono text-[10px] leading-relaxed text-emerald-200/90">
                  {minimizedPayload
                    ? JSON.stringify(minimizedPayload, null, 2)
                    : '// Click Check My Plan to inspect minimized payload'}
                </pre>
              </div>
            </div>
          )}

          {localMetrics.redactedNotesPreview && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px]">
              <span className="font-semibold text-slate-400">Cleaned Notes Preview (Local): </span>
              <span className="text-amber-200">{localMetrics.redactedNotesPreview}</span>
            </div>
          )}
        </div>

        {/* Where Each Task Ran */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-300">
            Automatic Decisions: Where Each Task Runs
          </div>
          <div className="space-y-2">
            {routingDecisions.map((decision) => {
              const badge = TARGET_BADGE[decision.target];
              return (
                <div
                  key={decision.taskId}
                  className="rounded-xl border border-slate-800 bg-slate-950/65 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {decision.target === 'LOCAL_ONLY' ? (
                        <Lock className="h-3.5 w-3.5 text-emerald-400" />
                      ) : decision.target === 'OFFLINE_DEFERRED' ? (
                        <HardDriveDownload className="h-3.5 w-3.5 text-amber-400" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                      )}
                      <span className="text-xs font-semibold text-slate-100">
                        {decision.label}
                      </span>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${badge.style}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    {decision.reason}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
