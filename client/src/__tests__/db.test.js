import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { computeLocalMetrics, DEFAULT_POLICY_BUNDLE, DEMO_PERSONAS } from '@datashadow/shared';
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

function createMockIndexedDB() {
  const databases = new Map();

  function makeRequest(executor) {
    const req = {
      result: undefined,
      error: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
    };
    queueMicrotask(() => {
      try {
        executor(req);
      } catch (err) {
        req.error = err;
        req.onerror?.({ target: req });
      }
    });
    return req;
  }

  return {
    _databases: databases,
    open(name) {
      return makeRequest((req) => {
        let stores = databases.get(name);
        const isNew = !stores;
        if (!stores) {
          stores = new Map();
          databases.set(name, stores);
        }

        const db = {
          objectStoreNames: {
            contains: (storeName) => stores.has(storeName),
          },
          createObjectStore(storeName, { keyPath }) {
            if (!stores.has(storeName)) {
              stores.set(storeName, { keyPath, records: new Map() });
            }
          },
          transaction(storeName) {
            const tx = {
              oncomplete: null,
              onerror: null,
              objectStore(targetName) {
                const store = stores.get(targetName ?? storeName);
                return {
                  get(key) {
                    return makeRequest((r) => {
                      r.result = store.records.get(key);
                      r.onsuccess?.({ target: r });
                      queueMicrotask(() => tx.oncomplete?.());
                    });
                  },
                  put(value) {
                    return makeRequest((r) => {
                      const key = value[store.keyPath];
                      store.records.set(key, value);
                      r.result = key;
                      r.onsuccess?.({ target: r });
                      queueMicrotask(() => tx.oncomplete?.());
                    });
                  },
                  delete(key) {
                    return makeRequest((r) => {
                      store.records.delete(key);
                      r.result = undefined;
                      r.onsuccess?.({ target: r });
                      queueMicrotask(() => tx.oncomplete?.());
                    });
                  },
                  getAll() {
                    return makeRequest((r) => {
                      r.result = Array.from(store.records.values());
                      r.onsuccess?.({ target: r });
                      queueMicrotask(() => tx.oncomplete?.());
                    });
                  },
                };
              },
            };
            return tx;
          },
          close() {},
        };

        req.result = db;
        if (isNew) {
          req.onupgradeneeded?.({ target: req });
        }
        req.onsuccess?.({ target: req });
      });
    },
  };
}

describe('Client IndexedDB Vault, Policy Cache & Offline Queue', () => {
  const originalIndexedDB = globalThis.indexedDB;
  let mockIdb;

  beforeEach(() => {
    mockIdb = createMockIndexedDB();
    globalThis.indexedDB = mockIdb;
  });

  afterEach(() => {
    globalThis.indexedDB = originalIndexedDB;
  });

  it('encrypts vault snapshots with AES-GCM-256 at rest and decrypts them cleanly', async () => {
    const profile = DEMO_PERSONAS[0].profile;
    const metrics = computeLocalMetrics(profile);

    const savedMeta = await saveVaultSnapshot(profile, metrics);
    expect(savedMeta.encrypted).toBe(true);
    expect(savedMeta.algorithm).toBe('AES-GCM-256');
    expect(savedMeta.ivPreview).toHaveLength(12);

    // Verify raw IndexedDB record does NOT store plaintext PII
    const rawVaultStore = mockIdb._databases.get('datashadow_zero_trust_vault').get('vault');
    const rawRecord = rawVaultStore.records.get('active_profile');
    expect(rawRecord.encrypted).toBe(true);
    expect(Array.isArray(rawRecord.ciphertext)).toBe(true);
    expect(JSON.stringify(rawRecord)).not.toContain(profile.fullName);
    expect(JSON.stringify(rawRecord)).not.toContain(profile.governmentId);

    const loaded = await loadVaultSnapshot();
    expect(loaded).not.toBeNull();
    expect(loaded.profile).toEqual(profile);
    expect(loaded.metrics).toEqual(metrics);
    expect(loaded.vaultMeta.encrypted).toBe(true);
  });

  it('caches and falls back to DEFAULT_POLICY_BUNDLE', async () => {
    const initial = await loadCachedPolicyBundle();
    expect(initial.bundle.version).toBe(DEFAULT_POLICY_BUNDLE.version);
    expect(initial.cachedAt).toBeNull();

    const customBundle = { ...DEFAULT_POLICY_BUNDLE, version: '2026.06-test' };
    await saveCachedPolicyBundle(customBundle);

    const reloaded = await loadCachedPolicyBundle();
    expect(reloaded.bundle.version).toBe('2026.06-test');
    expect(reloaded.cachedAt).toBeTruthy();
  });

  it('enqueues, updates, lists, and removes offline sync jobs', async () => {
    const job1 = await enqueueOfflineJob({ schemaVersion: '1.0', dtiBucket: 'LOW_UNDER_15' });
    const job2 = await enqueueOfflineJob({ schemaVersion: '1.0', dtiBucket: 'HIGH_OVER_45' });

    let jobs = await listQueuedJobs();
    expect(jobs).toHaveLength(2);
    expect(jobs.map((j) => j.id)).toContain(job1.id);

    await updateQueuedJob({ ...job1, attempts: 1, status: 'FAILED', lastError: 'HTTP 503' });
    jobs = await listQueuedJobs();
    expect(jobs.find((j) => j.id === job1.id)?.status).toBe('FAILED');

    await removeQueuedJob(job1.id);
    jobs = await listQueuedJobs();
    expect(jobs).toHaveLength(1);
    expect(jobs[0].id).toBe(job2.id);
  });

  it('fails gracefully when IndexedDB is unavailable', async () => {
    globalThis.indexedDB = undefined;
    const saved = await saveVaultSnapshot(DEMO_PERSONAS[0].profile, {});
    expect(saved.encrypted).toBe(false);
    expect(saved.algorithm).toBe('UNAVAILABLE');
    expect(await loadVaultSnapshot()).toBeNull();
    expect(await listQueuedJobs()).toEqual([]);
  });
});
