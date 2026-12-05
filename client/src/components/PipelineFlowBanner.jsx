import {
  ArrowRight,
  Cpu,
  Database,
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
  const criticalCount = classifiedValues.filter(
    (f) => f.effectiveSensitivity === 'CRITICAL_PII',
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
      step: '1',
      title: 'Classifier',
      detail: `${criticalCount} Critical · ${escalatedCount} Escalated`,
      icon: ScanSearch,
      tone: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
      badge: 'LOCAL',
    },
    {
      id: 'route',
      step: '2',
      title: 'Exec Router',
      detail: `${localTaskCount} Local · 1 ${isDeferred ? 'Deferred' : 'Remote'}`,
      icon: Cpu,
      tone: isDeferred
        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
        : 'border-sky-500/40 bg-sky-500/10 text-sky-200',
      badge: effectiveConnectivity,
    },
    {
      id: 'local',
      step: '3a',
      title: 'Local Engine',
      detail: `DTI ${localMetrics.dtiPercent}% · Score ${localMetrics.localCreditScore}`,
      icon: Lock,
      tone: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
      badge: vaultMeta?.encrypted ? 'AES-GCM' : 'IN-MEMORY',
    },
    {
      id: 'minimize',
      step: '3b',
      title: 'Minimizer + Guard',
      detail: minimizationStats
        ? `-${minimizationStats.reductionPercent}% bytes (${minimizationStats.fieldsStrippedCount} stripped)`
        : 'Ready to minimize',
      icon: firewallTriggered ? ShieldAlert : ShieldCheck,
      tone: firewallTriggered
        ? 'border-rose-500/60 bg-rose-500/20 text-rose-100'
        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
      badge: firewallTriggered ? 'BLOCKED RAW' : '0 PII',
    },
    {
      id: 'remote',
      step: '4',
      title: isDeferred ? 'Offline Queue' : 'Zero-PII Server',
      detail: isDeferred
        ? `${queuedJobs.length} queued · Cached policy`
        : report?.policyTier ?? 'Evaluating buckets',
      icon: isDeferred ? HardDriveDownload : Server,
      tone: isDeferred
        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
        : 'border-sky-500/40 bg-sky-500/10 text-sky-200',
      badge: isDeferred ? 'INDEXEDDB' : 'HTTP 200',
    },
    {
      id: 'reconstruct',
      step: '5',
      title: 'Reconstructor',
      detail: report
        ? `${report.currency} ${report.exactEstimatedMonthlyEmi.toLocaleString()}/mo EMI`
        : 'Merges locally',
      icon: Layers,
      tone: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
      badge: 'BROWSER RAM',
    },
  ];

  const totalRawFields = minimizationStats?.fieldsRawCount ?? 16;
  const strippedFields = minimizationStats?.fieldsStrippedCount ?? 11;

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/65 p-3.5 shadow-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-emerald-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Live Zero-Trust Architecture Flow
          </span>
          {vaultMeta?.encrypted && (
            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
              Vault Encrypted: {vaultMeta.algorithm} (IV {vaultMeta.ivPreview}…)
            </span>
          )}
        </div>

        {/* Traditional vs DataShadow Exposure Meter */}
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/25 px-2.5 py-1">
            <span className="text-slate-400">Traditional App:</span>
            <span className="font-mono font-semibold text-rose-300">
              {totalRawFields}/{totalRawFields} raw fields sent (100% PII)
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-2.5 py-1">
            <span className="text-slate-400">DataShadow Web:</span>
            <span className="font-mono font-semibold text-emerald-300">
              0 raw PII sent ({strippedFields} stripped)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div key={stage.id} className="relative flex items-stretch">
              <div
                className={`flex w-full flex-col justify-between rounded-xl border p-2.5 transition ${stage.tone}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="text-[11px] font-bold">
                      {stage.step}. {stage.title}
                    </span>
                  </div>
                  <span className="rounded bg-slate-950/70 px-1.5 py-0.5 font-mono text-[9px] font-semibold">
                    {stage.badge}
                  </span>
                </div>
                <div className="mt-1.5 truncate font-mono text-[10px] opacity-90">
                  {stage.detail}
                </div>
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
