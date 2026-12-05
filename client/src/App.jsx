import { useState } from 'react';
import { Info, X } from 'lucide-react';
import { ExecutionRouterPanel } from './components/ExecutionRouterPanel.jsx';
import { HeaderBar } from './components/HeaderBar.jsx';
import { PipelineFlowBanner } from './components/PipelineFlowBanner.jsx';
import { ProfileVaultPanel } from './components/ProfileVaultPanel.jsx';
import { ReconstructedOutputPanel } from './components/ReconstructedOutputPanel.jsx';
import { useDataShadow } from './hooks/useDataShadow.js';

const BANNER_STYLES = {
  emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200',
  amber: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  rose: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
  sky: 'border-sky-500/35 bg-sky-500/10 text-sky-200',
};

export function App() {
  const [showGuide, setShowGuide] = useState(true);

  const {
    profile,
    setProfile,
    activePersonaId,
    selectPersona,
    privacyMode,
    setPrivacyMode,
    simulatedConnectivity,
    setSimulatedConnectivity,
    effectiveConnectivity,
    browserOnline,
    classified,
    localMetrics,
    minimizedPayload,
    minimizationStats,
    routingDecisions,
    serverEvaluation,
    report,
    auditLog,
    queuedJobs,
    cachedPolicyVersion,
    vaultMeta,
    isRunning,
    statusBanner,
    firewallTestResult,
    runPipeline,
    flushOfflineQueue,
    testFirewallViolation,
    dismissFirewallTest,
    clearAuditLog,
    refreshAuditLog,
  } = useDataShadow();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <HeaderBar
        privacyMode={privacyMode}
        onChangePrivacyMode={(mode) => {
          setPrivacyMode(mode);
          void runPipeline(profile, effectiveConnectivity, mode);
        }}
        simulatedConnectivity={simulatedConnectivity}
        effectiveConnectivity={effectiveConnectivity}
        browserOnline={browserOnline}
        onChangeConnectivity={(conn) => {
          setSimulatedConnectivity(conn);
          void runPipeline(profile, conn, privacyMode);
        }}
        queuedJobs={queuedJobs}
        cachedPolicyVersion={cachedPolicyVersion}
        isRunning={isRunning}
        showGuide={showGuide}
        onToggleGuide={() => setShowGuide((prev) => !prev)}
        onRunPipeline={() => void runPipeline()}
        onTestFirewall={() => void testFirewallViolation()}
        onFlushQueue={() => void flushOfflineQueue()}
      />

      <main className="mx-auto max-w-[1480px] space-y-5 px-4 py-5 sm:px-6">
        {showGuide && (
          <section className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-slate-100">
                    New here? How DataShadow protects your personal data in 3 simple steps:
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 text-xs text-slate-300 md:grid-cols-3">
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                      <span className="font-semibold text-emerald-300">1. Enter or pick a profile (Left)</span>
                      <p className="mt-1 leading-relaxed text-slate-400">
                        Your name, ID, email, phone, and exact income stay on your device. Try typing
                        an email or phone number into Notes to see it get flagged automatically.
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                      <span className="font-semibold text-sky-300">2. Click &ldquo;Check My Plan&rdquo; (Middle)</span>
                      <p className="mt-1 leading-relaxed text-slate-400">
                        Your browser calculates your credit score and debt ratio locally, hides exact
                        numbers into safe ranges, and blocks any private data from leaving.
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                      <span className="font-semibold text-amber-300">3. View Plan &amp; Server Proof (Right)</span>
                      <p className="mt-1 leading-relaxed text-slate-400">
                        Get your exact monthly loan payment built on your device, and open{' '}
                        <strong className="text-slate-200">What Server Saw</strong> to verify zero
                        private details ever reached the server.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Hide guide"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {statusBanner && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
              BANNER_STYLES[statusBanner.tone]
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        <PipelineFlowBanner
          classified={classified}
          routingDecisions={routingDecisions}
          localMetrics={localMetrics}
          minimizationStats={minimizationStats}
          effectiveConnectivity={effectiveConnectivity}
          queuedJobs={queuedJobs}
          report={report}
          vaultMeta={vaultMeta}
          firewallTestResult={firewallTestResult}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ProfileVaultPanel
              profile={profile}
              classified={classified}
              activePersonaId={activePersonaId}
              onSelectPersona={selectPersona}
              onChangeProfile={setProfile}
              vaultMeta={vaultMeta}
            />
          </div>

          <div className="lg:col-span-4">
            <ExecutionRouterPanel
              profile={profile}
              localMetrics={localMetrics}
              routingDecisions={routingDecisions}
              minimizedPayload={minimizedPayload}
              minimizationStats={minimizationStats}
              firewallTestResult={firewallTestResult}
              onDismissFirewallTest={dismissFirewallTest}
            />
          </div>

          <div className="lg:col-span-4">
            <ReconstructedOutputPanel
              report={report}
              serverEvaluation={serverEvaluation}
              minimizedPayload={minimizedPayload}
              auditLog={auditLog}
              onRefreshAudit={() => void refreshAuditLog()}
              onClearAudit={() => void clearAuditLog()}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
