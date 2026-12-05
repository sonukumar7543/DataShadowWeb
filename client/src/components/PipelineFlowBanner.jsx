import {
  ArrowRight,
  Cpu,
  HardDriveDownload,
  Layers,
  Lock,
  ScanSearch,
  Server,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export function PipelineFlowBanner({
  classified,
  routingDecisions,
  localMetrics,
  minimizationStats,
  effectiveConnectivity,
  queuedJobs,
  report,
  vaultMeta,
  firewallTestResult,
}) {
  const classifiedValues = Object.values(classified);
  const privateCount = classifiedValues.filter(
    (f) => f.effectiveSensitivity === 'CRITICAL_PII' || f.effectiveSensitivity === 'SENSITIVE',
  ).length;
  const escalatedCount = classifiedValues.filter((f) => f.escalated).length;

  const localTaskCount = routingDecisions.filter((d) => d.target === 'LOCAL_ONLY').length;
  const remoteDecision = routingDecisions.find(
    (d) => d.taskId === 'macro_benchmark_and_policy_tier',
  );
  const isDeferred = remoteDecision?.target === 'OFFLINE_DEFERRED';
  const firewallTriggered = firewallTestResult.status === 'BLOCKED_AS_EXPECTED';

  const stages = [
    {
      id: 'classify',
      step: 'Step 1',
      title: 'Spot Private Info',
      detail:
        escalatedCount > 0
          ? `${privateCount} private fields (${escalatedCount} found in notes)`
          : `${privateCount} private fields kept local`,
      icon: ScanSearch,
      badge: 'On Device',
    },
    {
      id: 'route',
      step: 'Step 2',
      title: 'Decide Where to Run',
      detail: `${localTaskCount} on your device · 1 ${isDeferred ? 'saved offline' : 'safe check'}`,
      icon: Cpu,
      badge:
        effectiveConnectivity === 'ONLINE'
          ? 'Online'
          : effectiveConnectivity === 'RESTRICTED'
            ? 'Slow Net'
            : 'Offline',
    },
    {
      id: 'local',
      step: 'Step 3',
      title: 'Calculate Privately',
      detail: `Debt ratio ${localMetrics.dtiPercent}% · Score ${localMetrics.localCreditScore}`,
      icon: Lock,
      badge: vaultMeta?.encrypted ? 'Encrypted' : 'Private RAM',
    },
    {
      id: 'minimize',
      step: 'Step 4',
      title: 'Hide Names & Exact Numbers',
      detail: minimizationStats
        ? `${minimizationStats.fieldsStrippedCount} private fields hidden (-${minimizationStats.reductionPercent}% size)`
        : 'Ready to filter',
      icon: firewallTriggered ? ShieldAlert : ShieldCheck,
      badge: firewallTriggered ? 'Leak Blocked' : '0 Private Info',
    },
    {
      id: 'remote',
      step: 'Step 5',
      title: isDeferred ? 'Offline Fallback' : 'Get Rate & Build Plan',
      detail: report
        ? `${report.currency} ${report.exactEstimatedMonthlyEmi.toLocaleString()}/mo payment`
        : isDeferred
          ? `${queuedJobs.length} queued offline`
          : 'Building plan...',
      icon: isDeferred ? HardDriveDownload : report ? Layers : Server,
      badge: isDeferred ? 'Cached Rules' : 'Ready',
    },
  ];

  const totalRawFields = minimizationStats?.fieldsRawCount ?? 16;
  const strippedFields = minimizationStats?.fieldsStrippedCount ?? 11;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span className="text-sm font-semibold text-slate-100">
            How Your Data Is Protected (Live View)
          </span>
          {vaultMeta?.encrypted && (
            <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-xs text-slate-300">
              Saved safely on this device (Encrypted)
            </span>
          )}
        </div>

        {/* Simple Comparison */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-300">
            <span className="text-slate-400">Normal App: </span>
            <span className="font-semibold text-slate-200">
              Sends all {totalRawFields} private fields
            </span>
          </div>
          <div className="rounded-lg border border-emerald-500/40 bg-slate-950 px-3 py-1.5 text-slate-200">
            <span className="text-slate-400">DataShadow: </span>
            <span className="font-semibold text-emerald-400">
              Sends 0 private fields ({strippedFields} kept on device)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div key={stage.id} className="relative flex items-stretch">
              <div className="flex w-full flex-col justify-between rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-slate-100">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span className="text-xs font-semibold">
                      {stage.step}: {stage.title}
                    </span>
                  </div>
                  <span className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[11px] font-medium text-slate-300">
                    {stage.badge}
                  </span>
                </div>
                <div className="mt-2 text-xs text-slate-400">{stage.detail}</div>
              </div>
              {idx < stages.length - 1 && (
                <ArrowRight className="mx-0.5 hidden h-3.5 w-3.5 shrink-0 self-center text-slate-600 lg:block" />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
