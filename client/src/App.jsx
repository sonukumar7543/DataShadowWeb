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
        onRunPipeline={() => void runPipeline()}
        onTestFirewall={() => void testFirewallViolation()}
        onFlushQueue={() => void flushOfflineQueue()}
      />

      <main className="mx-auto max-w-[1600px] space-y-4 px-4 py-4 sm:px-6">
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

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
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
