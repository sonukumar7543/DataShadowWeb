import { DEFAULT_POLICY_BUNDLE } from '@datashadow/shared';

const DB_NAME = 'datashadow_zero_trust_vault';
const DB_VERSION = 2;

const STORE_VAULT = 'vault';
const STORE_VAULT_KEYS = 'vaultKeys';
const STORE_POLICY = 'policyCache';
const STORE_SYNC_QUEUE = 'syncQueue';

function openVaultDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_VAULT)) {
        db.createObjectStore(STORE_VAULT, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_VAULT_KEYS)) {
        db.createObjectStore(STORE_VAULT_KEYS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_POLICY)) {
        db.createObjectStore(STORE_POLICY, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_SYNC_QUEUE)) {
        db.createObjectStore(STORE_SYNC_QUEUE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function withStore(storeName, mode, run) {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = run(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB request failed on ${storeName}`));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

async function getOrCreateVaultKey() {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null;

  const existing = await withStore(STORE_VAULT_KEYS, 'readonly', (store) =>
    store.get('aes_gcm_key'),
  );
  if (existing?.cryptoKey) {
    return existing.cryptoKey;
  }

  const cryptoKey = await subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );

  await withStore(STORE_VAULT_KEYS, 'readwrite', (store) =>
    store.put({ key: 'aes_gcm_key', cryptoKey, createdAt: new Date().toISOString() }),
  );
  return cryptoKey;
}

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function saveVaultSnapshot(profile, metrics) {
  try {
    const savedAt = new Date().toISOString();
    const subtle = globalThis.crypto?.subtle;
    const key = await getOrCreateVaultKey();

    if (subtle && key && globalThis.crypto?.getRandomValues) {
      const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
      const plaintext = new TextEncoder().encode(JSON.stringify({ profile, metrics }));
      const ciphertext = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
      const entry = {
        key: 'active_profile',
        encrypted: true,
        algorithm: 'AES-GCM-256',
        iv: Array.from(iv),
        ciphertext: Array.from(new Uint8Array(ciphertext)),
        savedAt,
      };
      await withStore(STORE_VAULT, 'readwrite', (store) => store.put(entry));
      return { encrypted: true, algorithm: 'AES-GCM-256', ivPreview: toHex(iv).slice(0, 12), savedAt };
    }

    const fallbackEntry = {
      key: 'active_profile',
      encrypted: false,
      profile,
      metrics,
      savedAt,
    };
    await withStore(STORE_VAULT, 'readwrite', (store) => store.put(fallbackEntry));
    return { encrypted: false, algorithm: 'PLAINTEXT_FALLBACK', ivPreview: '', savedAt };
  } catch {
    return { encrypted: false, algorithm: 'UNAVAILABLE', ivPreview: '', savedAt: null };
  }
}

export async function loadVaultSnapshot() {
  try {
    const entry = await withStore(STORE_VAULT, 'readonly', (store) =>
      store.get('active_profile'),
    );
    if (!entry) return null;

    if (entry.encrypted && entry.ciphertext && entry.iv) {
      const subtle = globalThis.crypto?.subtle;
      const key = await getOrCreateVaultKey();
      if (!subtle || !key) return null;
      const decryptedBuffer = await subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(entry.iv) },
        key,
        new Uint8Array(entry.ciphertext),
      );
      const decoded = JSON.parse(new TextDecoder().decode(decryptedBuffer));
      return {
        profile: decoded.profile,
        metrics: decoded.metrics,
        savedAt: entry.savedAt,
        vaultMeta: {
          encrypted: true,
          algorithm: entry.algorithm ?? 'AES-GCM-256',
          ivPreview: toHex(new Uint8Array(entry.iv)).slice(0, 12),
          savedAt: entry.savedAt,
        },
      };
    }

    return {
      profile: entry.profile,
      metrics: entry.metrics,
      savedAt: entry.savedAt,
      vaultMeta: {
        encrypted: false,
        algorithm: 'PLAINTEXT_LEGACY',
        ivPreview: '',
        savedAt: entry.savedAt,
      },
    };
  } catch {
    return null;
  }
}

export async function saveCachedPolicyBundle(bundle) {
  try {
    const entry = {
      key: 'active_policy',
      bundle,
      cachedAt: new Date().toISOString(),
    };
    await withStore(STORE_POLICY, 'readwrite', (store) => store.put(entry));
  } catch {
    // Graceful no-op
  }
}

export async function loadCachedPolicyBundle() {
  try {
    const entry = await withStore(STORE_POLICY, 'readonly', (store) =>
      store.get('active_policy'),
    );
    if (entry?.bundle) {
      return { bundle: entry.bundle, cachedAt: entry.cachedAt };
    }
  } catch {
    // Fallback to bundled default
  }
  return { bundle: DEFAULT_POLICY_BUNDLE, cachedAt: null };
}

export async function enqueueOfflineJob(payload) {
  const job = {
    id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    payload,
    attempts: 0,
    status: 'PENDING',
  };
  try {
    await withStore(STORE_SYNC_QUEUE, 'readwrite', (store) => store.put(job));
  } catch {
    // Ignore storage error
  }
  return job;
}

export async function listQueuedJobs() {
  try {
    const jobs = await withStore(STORE_SYNC_QUEUE, 'readonly', (store) => store.getAll());
    return (jobs ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function removeQueuedJob(id) {
  try {
    await withStore(STORE_SYNC_QUEUE, 'readwrite', (store) => store.delete(id));
  } catch {
    // Ignore
  }
}

export async function updateQueuedJob(job) {
  try {
    await withStore(STORE_SYNC_QUEUE, 'readwrite', (store) => store.put(job));
  } catch {
    // Ignore
  }
}
