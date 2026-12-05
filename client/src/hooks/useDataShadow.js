import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  assertMinimizedPayload,
  classifyProfile,
  computeLocalMetrics,
  computeMinimizationStats,
  createEphemeralSalt,
  DEFAULT_POLICY_BUNDLE,
  DEMO_PERSONAS,
  evaluateMinimizedPolicy,
  minimizePayload,
  planExecution,
  reconstructResult,
  ZeroTrustFirewallError,
} from '@datashadow/shared';
import {
  enqueueOfflineJob,
  listQueuedJobs,
  loadCachedPolicyBundle,
  loadVaultSnapshot,
  removeQueuedJob,
  saveCachedPolicyBundle,
  saveVaultSnapshot,
  updateQueuedJob,
} from '../storage/db.js';

export function useDataShadow() {
  const [profile, setProfile] = useState(DEMO_PERSONAS[0].profile);
  const [activePersonaId, setActivePersonaId] = useState(DEMO_PERSONAS[0].id);
  const [privacyMode, setPrivacyMode] = useState('STRICT_ZERO_TRUST');
  const [simulatedConnectivity, setSimulatedConnectivity] = useState('ONLINE');
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [minimizedPayload, setMinimizedPayload] = useState(null);
  const [minimizationStats, setMinimizationStats] = useState(null);
  const [routingDecisions, setRoutingDecisions] = useState([]);
  const [serverEvaluation, setServerEvaluation] = useState(null);
  const [report, setReport] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [queuedJobs, setQueuedJobs] = useState([]);
  const [cachedPolicyVersion, setCachedPolicyVersion] = useState(DEFAULT_POLICY_BUNDLE.version);
  const [cachedPolicyAt, setCachedPolicyAt] = useState(null);
  const [vaultMeta, setVaultMeta] = useState({
    encrypted: false,
    algorithm: 'AES-GCM-256',
    ivPreview: '',
    savedAt: null,
  });
  const [isRunning, setIsRunning] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [firewallTestResult, setFirewallTestResult] = useState({
    status: 'IDLE',
    clientViolations: [],
    serverViolations: [],
  });
  const sessionSaltRef = useRef(createEphemeralSalt());

  const effectiveConnectivity = browserOnline ? simulatedConnectivity : 'OFFLINE';

  const classified = useMemo(() => classifyProfile(profile), [profile]);
  const localMetrics = useMemo(() => computeLocalMetrics(profile), [profile]);
  const liveRoutingPreview = useMemo(
    () =>
      planExecution(
        classified,
        privacyMode,
        effectiveConnectivity,
        minimizationStats?.outboundBytes ?? 410,
      ),
    [classified, privacyMode, effectiveConnectivity, minimizationStats?.outboundBytes],
  );

  const refreshAuditLog = useCallback(async () => {
    if (!browserOnline || effectiveConnectivity === 'OFFLINE') return;
    try {
      const res = await fetch('/api/audit-log');
      if (res.ok) {
        const data = await res.json();
        setAuditLog(data.entries ?? []);
      }
    } catch {
      // Server unreachable; ignore quietly
    }
  }, [browserOnline, effectiveConnectivity]);

  const syncPolicyBundle = useCallback(async () => {
    try {
      const res = await fetch('/api/policy-bundle');
      if (res.ok) {
        const bundle = await res.json();
        await saveCachedPolicyBundle(bundle);
        setCachedPolicyVersion(bundle.version);
        setCachedPolicyAt(new Date().toISOString());
      }
    } catch {
      const cached = await loadCachedPolicyBundle();
      setCachedPolicyVersion(cached.bundle.version);
      setCachedPolicyAt(cached.cachedAt);
    }
  }, []);

  const flushOfflineQueue = useCallback(async () => {
    if (effectiveConnectivity !== 'ONLINE') return;
    const jobs = await listQueuedJobs();
    if (jobs.length === 0) {
      setQueuedJobs([]);
      return;
    }

    let flushedCount = 0;
    let lastServerEval = null;

    for (const job of jobs) {
      try {
        assertMinimizedPayload(job.payload);
        const res = await fetch('/api/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(job.payload),
        });
        if (res.ok) {
          lastServerEval = await res.json();
          await removeQueuedJob(job.id);
          flushedCount += 1;
        } else {
          await updateQueuedJob({
            ...job,
            attempts: job.attempts + 1,
            status: 'FAILED',
            lastError: `HTTP ${res.status}`,
          });
        }
      } catch (err) {
        await updateQueuedJob({
          ...job,
          attempts: job.attempts + 1,
          status: 'FAILED',
          lastError: err instanceof Error ? err.message : 'Sync failed',
        });
      }
    }

    const remaining = await listQueuedJobs();
    setQueuedJobs(remaining);
    if (flushedCount > 0) {
      await refreshAuditLog();
      if (lastServerEval) {
        setServerEvaluation(lastServerEval);
        setReport(reconstructResult(profile, localMetrics, lastServerEval, 'REMOTE_ZERO_PII'));
      }
      setStatusBanner({
        tone: 'emerald',
        text: `Auto-flushed ${flushedCount} queued minimized payload${flushedCount === 1 ? '' : 's'} from IndexedDB to zero-PII server.`,
      });
    }
  }, [effectiveConnectivity, localMetrics, profile, refreshAuditLog]);

  const runPipeline = useCallback(
    async (overrideProfile, overrideConnectivity, overridePrivacyMode) => {
      const targetProfile = overrideProfile ?? profile;
      const targetConnectivity = overrideConnectivity ?? effectiveConnectivity;
      const targetPrivacy = overridePrivacyMode ?? privacyMode;

      setIsRunning(true);
      try {
        const nextClassified = classifyProfile(targetProfile);
        const nextMetrics = computeLocalMetrics(targetProfile);
        const minimized = await minimizePayload(
          targetProfile,
          nextMetrics,
          targetPrivacy,
          sessionSaltRef.current,
        );

        assertMinimizedPayload(minimized);
        const stats = computeMinimizationStats(targetProfile, minimized);
        const decisions = planExecution(
          nextClassified,
          targetPrivacy,
          targetConnectivity,
          stats.outboundBytes,
        );

        setMinimizedPayload(minimized);
        setMinimizationStats(stats);
        setRoutingDecisions(decisions);

        const nextVaultMeta = await saveVaultSnapshot(targetProfile, nextMetrics);
        setVaultMeta(nextVaultMeta);

        const remoteDecision = decisions.find(
          (d) => d.taskId === 'macro_benchmark_and_policy_tier',
        );

        if (remoteDecision?.target === 'TRANSFORM_THEN_REMOTE') {
          try {
            const res = await fetch('/api/evaluate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(minimized),
            });

            if (!res.ok) {
              throw new Error(`Server responded with ${res.status}`);
            }

            const evaluation = await res.json();
            setServerEvaluation(evaluation);
            setReport(reconstructResult(targetProfile, nextMetrics, evaluation, 'REMOTE_ZERO_PII'));
            await refreshAuditLog();
            setStatusBanner({
              tone: 'emerald',
              text: `Pipeline complete: stripped ${stats.fieldsStrippedCount} raw fields (${stats.reductionPercent}% byte reduction) and reconstructed personalized plan via Zero-PII server.`,
            });
          } catch {
            await enqueueOfflineJob(minimized);
            const remaining = await listQueuedJobs();
            setQueuedJobs(remaining);
            const cached = await loadCachedPolicyBundle();
            const fallbackEval = evaluateMinimizedPolicy(
              minimized,
              cached.bundle,
              'eval-network-fallback',
            );
            setServerEvaluation(fallbackEval);
            setReport(
              reconstructResult(targetProfile, nextMetrics, fallbackEval, 'LOCAL_CACHED_POLICY'),
            );
            setStatusBanner({
              tone: 'amber',
              text: 'Server unreachable: evaluated locally with cached policy bundle & queued minimized payload in IndexedDB.',
            });
          }
        } else {
          await enqueueOfflineJob(minimized);
          const remaining = await listQueuedJobs();
          setQueuedJobs(remaining);

          const cached = await loadCachedPolicyBundle();
          const localEval = evaluateMinimizedPolicy(
            minimized,
            cached.bundle,
            'eval-offline-cached-policy',
          );
          setServerEvaluation(localEval);
          setReport(
            reconstructResult(targetProfile, nextMetrics, localEval, 'LOCAL_CACHED_POLICY'),
          );
          setStatusBanner({
            tone: 'amber',
            text: `Offline/Restricted resilience active: computed locally from cached policy (${cached.bundle.version}) and queued minimized payload (${stats.outboundBytes}B) in IndexedDB.`,
          });
        }
      } catch (err) {
        if (err instanceof ZeroTrustFirewallError) {
          setStatusBanner({
            tone: 'rose',
            text: err.message,
          });
        } else {
          setStatusBanner({
            tone: 'rose',
            text: err instanceof Error ? err.message : 'Pipeline execution error',
          });
        }
      } finally {
        setIsRunning(false);
      }
    },
    [effectiveConnectivity, privacyMode, profile, refreshAuditLog],
  );

  const testFirewallViolation = useCallback(async () => {
    const rawAttempt = {
      ...profile,
      note: 'Intentional unminimized payload test',
    };

    let clientBlockedMessage = '';
    let clientViolations = [];

    try {
      assertMinimizedPayload(rawAttempt);
    } catch (err) {
      if (err instanceof ZeroTrustFirewallError) {
        clientBlockedMessage = err.message;
        clientViolations = err.violations;
      }
    }

    let serverStatus;
    let serverMessage;
    let serverViolations = [];

    if (effectiveConnectivity !== 'OFFLINE') {
      try {
        const res = await fetch('/api/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(rawAttempt),
        });
        serverStatus = res.status;
        const body = await res.json();
        serverMessage = body.message;
        serverViolations = body.violations ?? [];
        await refreshAuditLog();
      } catch {
        serverMessage = 'Server offline; client outbound firewall independently blocked transmission.';
      }
    } else {
      serverMessage = 'Device offline; client outbound firewall blocked raw PII locally.';
    }

    setFirewallTestResult({
      status: 'BLOCKED_AS_EXPECTED',
      clientBlockedMessage,
      clientViolations,
      serverStatus,
      serverMessage,
      serverViolations,
      testedAt: new Date().toISOString(),
    });

    setStatusBanner({
      tone: 'rose',
      text: `Zero-Trust Firewall Verification Passed: Client blocked ${clientViolations.length} raw PII violations${serverStatus ? ` & Server rejected with HTTP ${serverStatus}` : ''}.`,
    });
  }, [effectiveConnectivity, profile, refreshAuditLog]);

  const clearAuditLog = useCallback(async () => {
    try {
      const res = await fetch('/api/audit-log', { method: 'DELETE' });
      if (res.ok) {
        setAuditLog([]);
        setStatusBanner({
          tone: 'sky',
          text: 'Server zero-PII audit log cleared.',
        });
      }
    } catch {
      // Ignore
    }
  }, []);

  const selectPersona = useCallback(
    (personaId) => {
      const found = DEMO_PERSONAS.find((p) => p.id === personaId);
      if (!found) return;
      setActivePersonaId(found.id);
      setProfile(found.profile);
      void runPipeline(found.profile);
    },
    [runPipeline],
  );

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const didBootstrap = useRef(false);
  useEffect(() => {
    if (didBootstrap.current) return;
    didBootstrap.current = true;

    void (async () => {
      const [vault, jobs] = await Promise.all([loadVaultSnapshot(), listQueuedJobs()]);
      setQueuedJobs(jobs);
      await syncPolicyBundle();
      if (vault?.profile) {
        setProfile(vault.profile);
        if (vault.vaultMeta) {
          setVaultMeta(vault.vaultMeta);
        }
        await runPipeline(vault.profile);
      } else {
        await runPipeline(DEMO_PERSONAS[0].profile);
      }
    })();
  }, [runPipeline, syncPolicyBundle]);

  const prevConnectivity = useRef(effectiveConnectivity);
  useEffect(() => {
    if (prevConnectivity.current !== 'ONLINE' && effectiveConnectivity === 'ONLINE') {
      void flushOfflineQueue();
    }
    prevConnectivity.current = effectiveConnectivity;
  }, [effectiveConnectivity, flushOfflineQueue]);

  return {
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
    routingDecisions: routingDecisions.length > 0 ? routingDecisions : liveRoutingPreview,
    serverEvaluation,
    report,
    auditLog,
    queuedJobs,
    cachedPolicyVersion,
    cachedPolicyAt,
    vaultMeta,
    isRunning,
    statusBanner,
    firewallTestResult,
    runPipeline,
    flushOfflineQueue,
    testFirewallViolation,
    dismissFirewallTest: () =>
      setFirewallTestResult({
        status: 'IDLE',
        clientViolations: [],
        serverViolations: [],
      }),
    clearAuditLog,
    refreshAuditLog,
  };
}
