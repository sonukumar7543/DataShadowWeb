import {
  Activity,
  DatabaseZap,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';

export function HeaderBar({
  privacyMode,
  onChangePrivacyMode,
  simulatedConnectivity,
  effectiveConnectivity,
  browserOnline,
  onChangeConnectivity,
  queuedJobs,
  cachedPolicyVersion,
  isRunning,
  onRunPipeline,
  onTestFirewall,
  onFlushQueue,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 shadow-lg shadow-emerald-950/40">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
                DataShadow Web
              </h1>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                ZERO-TRUST GLASS-BOX
              </span>
              <span className="hidden rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400 md:inline-block">
                Policy {cachedPolicyVersion}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Browser-first sensitivity classification, local compute &amp; zero-PII reconstruction
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Privacy Mode Toggle */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-1">
            <span className="px-2 text-[11px] font-medium text-slate-400">Mode</span>
            <button
              type="button"
              onClick={() => onChangePrivacyMode('STRICT_ZERO_TRUST')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                privacyMode === 'STRICT_ZERO_TRUST'
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lock className="h-3 w-3" />
              Strict Zero-Trust
            </button>
            <button
              type="button"
              onClick={() => onChangePrivacyMode('BALANCED')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                privacyMode === 'BALANCED'
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Balanced
            </button>
          </div>

          {/* Connectivity Simulator */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-1">
            <span className="px-2 text-[11px] font-medium text-slate-400">Network</span>
            {['ONLINE', 'RESTRICTED', 'OFFLINE'].map((mode) => {
              const active = (browserOnline ? simulatedConnectivity : 'OFFLINE') === mode;
              const Icon = mode === 'ONLINE' ? Wifi : mode === 'RESTRICTED' ? Zap : WifiOff;
              const activeStyles =
                mode === 'ONLINE'
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : mode === 'RESTRICTED'
                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                    : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40';
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeConnectivity(mode)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    active ? activeStyles : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {mode === 'ONLINE'
                    ? 'Online'
                    : mode === 'RESTRICTED'
                      ? 'Restricted'
                      : 'Offline'}
                </button>
              );
            })}
          </div>

          {/* Offline Sync Queue Badge */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-xs">
            <DatabaseZap
              className={`h-3.5 w-3.5 ${
                queuedJobs.length > 0 ? 'text-amber-400' : 'text-slate-500'
              }`}
            />
            <span className="text-slate-300">
              Queue:{' '}
              <strong className="font-mono text-slate-100">{queuedJobs.length}</strong>
            </span>
            {queuedJobs.length > 0 && effectiveConnectivity === 'ONLINE' && (
              <button
                type="button"
                onClick={onFlushQueue}
                className="ml-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/30"
              >
                Flush
              </button>
            )}
          </div>

          {/* Primary Actions */}
          <button
            type="button"
            onClick={onTestFirewall}
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Test Firewall
          </button>

          <button
            type="button"
            disabled={isRunning}
            onClick={onRunPipeline}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {isRunning ? (
              <Activity className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            {isRunning ? 'Executing...' : 'Run Pipeline'}
          </button>
        </div>
      </div>
    </header>
  );
}
