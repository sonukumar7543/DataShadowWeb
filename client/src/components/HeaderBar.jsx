import {
  Activity,
  DatabaseZap,
  HelpCircle,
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
  showGuide,
  onToggleGuide,
  onRunPipeline,
  onTestFirewall,
  onFlushQueue,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 shadow-lg shadow-emerald-950/40">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
                DataShadow Web
              </h1>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Privacy-First App
              </span>
              <span
                title={`Offline policy version ${cachedPolicyVersion}`}
                className="hidden rounded-full border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400 lg:inline-block"
              >
                Rules v{cachedPolicyVersion}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Your name, ID, and exact salary stay on your device — only safe ranges reach the server
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Privacy Level */}
          <div
            title="Choose how strictly DataShadow limits network requests"
            className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-1"
          >
            <span className="px-2 text-[11px] font-medium text-slate-400">Privacy</span>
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
              Max Privacy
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

          {/* Connection Simulator */}
          <div
            title="Test how the app works with fast, slow, or no internet"
            className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-1"
          >
            <span className="px-2 text-[11px] font-medium text-slate-400">Internet</span>
            {[
              { id: 'ONLINE', label: 'Online', Icon: Wifi },
              { id: 'RESTRICTED', label: 'Slow', Icon: Zap },
              { id: 'OFFLINE', label: 'Offline', Icon: WifiOff },
            ].map(({ id, label, Icon }) => {
              const active = (browserOnline ? simulatedConnectivity : 'OFFLINE') === id;
              const activeStyles =
                id === 'ONLINE'
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : id === 'RESTRICTED'
                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                    : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40';
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeConnectivity(id)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    active ? activeStyles : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Saved Offline Counter */}
          {queuedJobs.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs">
              <DatabaseZap className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-amber-200">
                Saved Offline: <strong>{queuedJobs.length}</strong>
              </span>
              {effectiveConnectivity === 'ONLINE' && (
                <button
                  type="button"
                  onClick={onFlushQueue}
                  className="ml-1 rounded bg-amber-500/25 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/35"
                >
                  Send Now
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleGuide}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              showGuide
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Guide
          </button>

          <button
            type="button"
            onClick={onTestFirewall}
            title="Try sending raw private info to prove our privacy lock blocks it"
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Test Privacy Block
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
            {isRunning ? 'Checking...' : 'Check My Plan'}
          </button>
        </div>
      </div>
    </header>
  );
}
