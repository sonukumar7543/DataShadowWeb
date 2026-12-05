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
    label: 'LOCAL_ONLY',
    style: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  TRANSFORM_THEN_REMOTE: {
    label: 'TRANSFORM_THEN_REMOTE',
    style: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  },
  REMOTE_ONLY: {
    label: 'REMOTE_ONLY',
    style: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  },
  OFFLINE_DEFERRED: {
    label: 'OFFLINE_DEFERRED',
    style: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
};

export function ExecutionRouterPanel({
  profile,
  localMetrics,
  routingDecisions,
  minimizedPayload,
  minimizationStats,
  firewallTestResult,
  onDismissFirewallTest,
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/65 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            2. Execution Router &amp; Wire Minimization
          </h2>
        </div>
        {minimizationStats && (
          <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
            -{minimizationStats.reductionPercent}% Wire Bytes
          </span>
        )}
      </div>

      <div className="space-y-4 p-4">
        {/* Local Compute Metrics Snapshot */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Local DTI</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300">
              {localMetrics.dtiPercent}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Local Score</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-sky-300">
              {localMetrics.localCreditScore}/850
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Runway</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-amber-300">
              {localMetrics.emergencyRunwayMonths} mo
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">PII Stripped</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-rose-300">
              {minimizationStats?.fieldsStrippedCount ?? 0} /{' '}
              {minimizationStats?.fieldsRawCount ?? 16}
            </div>
          </div>
        </div>

        {/* Firewall Enforcement Proof */}
        {firewallTestResult.status === 'BLOCKED_AS_EXPECTED' && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                <ShieldBan className="h-4 w-4 text-rose-400" />
                Zero-Trust Firewall Violation Test: BLOCKED AS EXPECTED
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-rose-300">
                  Client + Server Enforced
                </span>
                {onDismissFirewallTest && (
                  <button
                    type="button"
                    onClick={onDismissFirewallTest}
                    className="rounded border border-rose-500/40 bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-rose-200 hover:bg-rose-500/20"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1 text-[11px] text-rose-200/90">
              {firewallTestResult.clientBlockedMessage}
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-rose-500/30 bg-slate-950/70 p-2">
                <div className="mb-1 font-mono text-[10px] font-semibold text-rose-300">
                  Client Outbound Firewall ({firewallTestResult.clientViolations.length} blocked)
                </div>
                <ul className="max-h-24 space-y-0.5 overflow-y-auto font-mono text-[10px] text-slate-300">
                  {firewallTestResult.clientViolations.slice(0, 6).map((v, i) => (
                    <li key={i}>• {v}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-rose-500/30 bg-slate-950/70 p-2">
                <div className="mb-1 font-mono text-[10px] font-semibold text-rose-300">
                  Server Inbound Firewall (
                  {firewallTestResult.serverStatus
                    ? `HTTP ${firewallTestResult.serverStatus}`
                    : 'Offline'}
                  )
                </div>
                <p className="text-[10px] text-slate-300">{firewallTestResult.serverMessage}</p>
                {firewallTestResult.serverViolations.length > 0 && (
                  <ul className="mt-1 max-h-16 space-y-0.5 overflow-y-auto font-mono text-[10px] text-slate-400">
                    {firewallTestResult.serverViolations.slice(0, 4).map((v, i) => (
                      <li key={i}>• {v}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Computation Classification & Routing Graph */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Automatic Execution Decisions ({routingDecisions.length} Tasks)
            </span>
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
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${badge.style}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {decision.reason}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                    <span className="text-slate-500">Inputs:</span>
                    {decision.inputSensitivities.map((s) => (
                      <span
                        key={s}
                        className="rounded bg-slate-900 px-1.5 py-0.5 text-slate-300 ring-1 ring-slate-800"
                      >
                        {s}
                      </span>
                    ))}
                    {decision.blockedFields.length > 0 && (
                      <span className="ml-auto text-rose-300/90">
                        Blocked raw: {decision.blockedFields.length} fields
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Raw Local vs Minimized Wire Payload Diff */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <ArrowRightLeft className="h-3.5 w-3.5 text-emerald-400" />
              Glass-Box Wire Diff (Local Vault vs. Outbound Payload)
            </span>
            {minimizationStats && (
              <span className="font-mono text-[10px] text-slate-400">
                {minimizationStats.rawBytes}B raw → {minimizationStats.outboundBytes}B wire
              </span>
            )}
          </div>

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
                  : '// Run pipeline to inspect minimized payload'}
              </pre>
            </div>
          </div>

          {localMetrics.redactedNotesPreview && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px]">
              <span className="font-mono text-[10px] font-semibold text-slate-400">
                LOCAL REDACTED NOTES PREVIEW:{' '}
              </span>
              <span className="font-mono text-amber-200">
                {localMetrics.redactedNotesPreview}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
