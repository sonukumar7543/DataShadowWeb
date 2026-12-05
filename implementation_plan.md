# DataShadow Web: Zero-Trust Personal Data Architecture — Implementation Plan

## Goal Description
Build **DataShadow Web** for the **SNH '26 Web Development Track** (`SNH-WD-03`), demonstrating a browser-first, zero-trust web architecture where sensitive data is classified, processed, and transformed locally in the browser so the server only ever receives the minimum derived representation needed to fulfill a request—even under restricted or offline connectivity.

To make every requirement concrete, measurable, and visually obvious to judges in a 2-minute demo, the application implements a **Zero-Trust Personal Credit & Financial Wellness Engine** paired with a live **"Glass-Box" Architecture Inspector** showing:
1. **Sensitive-data classification** (schema-driven + pattern-based PII detection).
2. **Computation classification & automatic execution routing** (`LOCAL_ONLY`, `TRANSFORM_THEN_REMOTE`, `REMOTE_POLICY_LOOKUP`, `OFFLINE_DEFERRED`) based on data sensitivity, policy rules, and live network state.
3. **Pre-transmission data minimization** (bucketing, ratio derivation, salted hashing, and an outbound schema firewall that blocks raw PII).
4. **Restricted-connectivity resilience** (IndexedDB local vault, cached policy bundles, and an offline sync queue for minimized payloads).
5. **Client-side result reconstruction** (combininDataShadow Web: Zero-Trust Personal Data Architecture
Problem Statement
Traditional web applications often send user data to servers simply because the architecture was designed around centralized processing.

Challenge the assumption.

Build a web application where sensitive computation happens locally whenever possible, while the server receives only the minimum representation required.

Challenge
Develop a browser-first architecture capable of:

Identifying sensitive fields
Classifying computation
Deciding local vs remote execution
Transforming data before transmission
Maintaining functionality under restricted connectivity
Reconstructing server-side results without exposing raw sensitive data
Example
Instead of sending:
Complete personal profile

the browser computes a required feature locally and sends:
Privacy-preserving derived representation

Expected Output
Teams should demonstrate:

Sensitive-data classification
Local computation
Remote computation
Automatic execution decisions
Data minimization
Functional results without unnecessary raw-data transmissionDataShadow Web: Zero-Trust Personal Data Architecture
Problem Statement
Traditional web applications often send user data to servers simply because the architecture was designed around centralized processing.

Challenge the assumption.

Build a web application where sensitive computation happens locally whenever possible, while the server receives only the minimum representation required.

Challenge
Develop a browser-first architecture capable of:

Identifying sensitive fields
Classifying computation
Deciding local vs remote execution
Transforming data before transmission
Maintaining functionality under restricted connectivity
Reconstructing server-side results without exposing raw sensitive data
Example
Instead of sending:
Complete personal profile

the browser computes a required feature locally and sends:
Privacy-preserving derived representation

Expected Output
Teams should demonstrate:

Sensitive-data classification
Local computation
Remote computation
Automatic execution decisions
Data minimization
Functional results without unnecessary raw-data transmissiong generic server policy/benchmark vectors with local raw values in memory so personalized results appear without exposing raw data to the server).

```mermaid
flowchart LR
    subgraph Browser["Browser (Zero-Trust Client Boundary)"]
        Input["User Profile & Financial Inputs<br/>(Name, Govt ID, Income, Debt, Ledger)"]
        Classifier["1. Sensitivity Classifier<br/>(Schema + Regex PII Scanner)"]
        Router["2. Computation Classifier &<br/>Execution Router<br/>(Policy + Connectivity + Mode)"]
        LocalExec["3a. Local Compute Engine<br/>(DTI, Savings Rate, Risk Score,<br/>Local Vault in IndexedDB)"]
        Transformer["3b. Data Minimizer &<br/>Outbound Wire Firewall<br/>(Buckets, Flags, SHA-256 Digest)"]
        OfflineQ["IndexedDB Offline Sync Queue<br/>(Minimized Payloads Only)"]
        Reconstruct["5. Client-Side Result<br/>Reconstructor<br/>(Merges Server Vector + Raw Local Data)"]

        Input --> Classifier --> Router
        Router -->|"CRITICAL_PII / SENSITIVE / Offline"| LocalExec
        Router -->|"DERIVABLE (Online)"| Transformer
        Router -->|"Restricted / Offline"| OfflineQ
        LocalExec --> Reconstruct
        OfflineQ -.->|"Auto-flush on reconnect"| Transformer
    end

    subgraph Server["Remote Server (Zero-PII Zone)"]
        Firewall["Inbound Zero-Trust Firewall<br/>(Rejects Raw PII / Unminimized Keys)"]
        RemoteExec["4. Remote Policy &<br/>Peer Benchmark Engine"]
        AuditLog["Server Audit Inspector<br/>(Stores Exact Received Payloads)"]

        Firewall --> RemoteExec --> AuditLog
    end

    Transformer -->|"HTTPS: Derived Buckets Only<br/>(0 raw PII fields)"| Firewall
    RemoteExec -->|"Non-PII Policy Tier &<br/>Peer Percentile Curve"| Reconstruct
```

---

## User Review Required

> [!IMPORTANT]
> **Target Domain Choice:** The plan uses a **Personal Credit & Financial Wellness Engine** (income, debt, government ID, expense breakdown) as the concrete application demonstrating DataShadow Web's zero-trust pipeline. This makes PII vs. derived-feature separation intuitive for judges, while keeping the core classification/routing/minimization engine domain-agnostic and reusable.

> [!NOTE]
> **Package Installation:** Because the workspace (`C:\Users\ASUS\OneDrive\Desktop\spectov`) is currently empty and `pnpm` is not installed, implementation will initialize a Node/TypeScript workspace using **`npm`** (v11.13.0) with Node.js `v24.16.0`. Installing npm packages requires network access during setup.

---

## Open Questions

1. **Domain Preference:** Are you happy using the **Personal Credit & Financial Wellness Engine** as the showcase app, or would you prefer another domain (e.g., **Health Symptom & Insurance Risk Screener** or **Candidate Job/Salary Matcher**)?
2. **UI Theme & Complexity:** Do you prefer a **dark security/devtools aesthetic** (highlighting live network diffs, encryption/redaction metrics, and execution graphs) or a **clean light fintech UI** with a toggleable "Architecture Inspector" drawer? *(Default in plan: split-screen Glass-Box UI with a dark security inspector panel so judges immediately see both user UX and zero-trust internals.)*

---

## Proposed Changes

Project structure in `C:\Users\ASUS\OneDrive\Desktop\spectov`:
- `package.json` — Root workspace scripts (`dev`, `build`, `test`) using `concurrently` or npm workspaces (`shared`, `client`, `server`).
- `shared/` — Pure TypeScript zero-trust core engine (100% unit-testable in Node & browser).
- `client/` — React + TypeScript + Vite + Tailwind CSS browser application with IndexedDB persistence and Glass-Box inspector.
- `server/` — Express + TypeScript zero-PII backend with inbound PII-rejection firewall and live audit endpoint.

---

### Root Workspace & Tooling

#### [NEW] [package.json](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/package.json)
Defines npm workspaces (`shared`, `client`, `server`) and unified scripts:
- `npm run dev` — Launches the TypeScript API server (`:4000`) and Vite frontend (`:5173`) together.
- `npm run test` — Runs Vitest unit & integration tests across `shared`, `client`, and `server`.
- `npm run build` — Type-checks and builds all workspaces.

---

### Shared Zero-Trust Core (`shared/`)

All classification, routing, minimization, and reconstruction logic lives in deterministic, well-typed TypeScript modules shared between client runtime and automated tests.

#### [NEW] [types.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/shared/src/types.ts)
Core domain and architecture contracts:
- `SensitivityLevel = 'PUBLIC' | 'DERIVABLE' | 'SENSITIVE' | 'CRITICAL_PII'`
- `ExecutionTarget = 'LOCAL_ONLY' | 'TRANSFORM_THEN_REMOTE' | 'REMOTE_ONLY' | 'OFFLINE_DEFERRED'`
- `PrivacyMode = 'STRICT_ZERO_TRUST' | 'BALANCED'`
- `ConnectivityState = 'ONLINE' | 'RESTRICTED' | 'OFFLINE'`
- `RawUserProfile`, `ClassifiedField`, `ComputationTask`, `RoutingDecision`, `MinimizedPayload`, `ServerEvaluationResponse`, `ReconstructedReport`.

#### [NEW] [classifier.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/shared/src/classifier.ts)
**Sensitive-Data Classifier:**
1. **Schema-based classification:** Maps profile attributes to sensitivity levels:
   - `CRITICAL_PII`: `fullName`, `governmentId` (PAN/SSN/Aadhaar), `email`, `phone`, `exactAddress`
   - `SENSITIVE`: `dateOfBirth`, `exactMonthlyIncome`, `exactMonthlyDebt`, `exactSavingsBalance`, `rawExpenseNotes`
   - `DERIVABLE`: `requestedLoanAmount`, `loanTenureMonths`, `employmentType`, `dependentsCount`
   - `PUBLIC`: `currency`, `regionCode`
2. **Pattern-based scanner (`scanArbitraryText`):** Detects unannotated PII inside free-text fields (e.g., email addresses, 10–12 digit IDs/phone numbers, PAN/SSN patterns, currency figures) and automatically upgrades field sensitivity to `CRITICAL_PII` or `SENSITIVE` with matched rule explanations.

```ts
export function classifyProfile(profile: RawUserProfile): Record<keyof RawUserProfile, ClassifiedField> {
  // Combines static policy sensitivity with live regex pattern detection on free-text fields
}
```

#### [NEW] [planner.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/shared/src/planner.ts)
**Computation Classifier & Execution Decision Engine:**
Evaluates a graph of named computation steps against `(classifiedFields, privacyMode, connectivityState)`:
- `pii_redaction_and_digest` (`CRITICAL_PII`) -> Always `LOCAL_ONLY`
- `financial_ratios` (DTI, savings rate, net disposable income from `SENSITIVE` inputs) -> Always `LOCAL_ONLY`
- `local_baseline_score` -> `LOCAL_ONLY` (also acts as full fallback under `OFFLINE` / `RESTRICTED`)
- `feature_bucketing` -> `LOCAL_ONLY` (produces `incomeBand`, `dtiBucket`, `utilizationTier`, `ageBracket`)
- `macro_benchmark_and_policy_tier` ->
  - When `ONLINE`: `TRANSFORM_THEN_REMOTE` (runs remotely on minimized payload only)
  - When `RESTRICTED` and payload > threshold or `OFFLINE`: `OFFLINE_DEFERRED` (uses cached policy bundle locally + queues minimized payload for later sync)

Every decision emits a structured `RoutingDecision` containing `taskId`, `target`, `reason`, `inputSensitivities`, and `allowedOutboundFields` so the UI can explain *why* each computation ran locally or remotely.

#### [NEW] [transformer.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/shared/src/transformer.ts)
**Data Minimization & Outbound Wire Firewall:**
1. Computes exact financial metrics locally (`dtiPercent`, `savingsRatePercent`, `disposableIncome`).
2. Converts raw sensitive numbers into coarse privacy-preserving buckets (e.g., `incomeBand: 'BAND_50K_100K'`, `dtiBucket: 'MODERATE_20_35'`, `ageBracket: '26_35'`).
3. Generates an ephemeral pseudonymous session hash (`SHA-256` via Web Crypto / Node `crypto`) so no raw name or government ID leaves the browser.
4. **Outbound Firewall (`assertMinimizedPayload`):** Runtime guard executed immediately before any `fetch` call—scans every key/value recursively to guarantee zero `CRITICAL_PII` or raw `SENSITIVE` fields exist in the serialized JSON, and computes minimization stats (`rawBytes`, `outboundBytes`, `fieldsStrippedCount`, `reductionPercent`).

#### [NEW] [reconstructor.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/shared/src/reconstructor.ts)
**Client-Side Result Reconstruction:**
Combines:
- The **remote response** (generic policy tier, base APR range, peer percentile curve, macro risk flags—containing zero PII)
- With the **local raw state** (`fullName`, exact `dtiPercent`, exact `disposableIncome`, exact `requestedLoanAmount`)

Produces the user-facing personalized output (personalized greeting, exact estimated monthly EMI, customized debt-reduction rupees/dollar target, and step-by-step recommendations) *solely inside the browser*.

---

### Backend Server (`server/`)

#### [NEW] [index.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/server/src/index.ts)
Minimal Express + TypeScript server on port `4000`:
- `GET /api/health` — Connectivity & latency check endpoint.
- `GET /api/policy-bundle` — Returns versioned macro lending rules & peer curve tables for offline browser caching.
- `POST /api/evaluate` — Protected by **Inbound Zero-Trust Firewall** middleware (`rejectRawPII`):
  - Rejects HTTP `400` if forbidden raw field names (`fullName`, `governmentId`, `email`, `phone`, `exactMonthlyIncome`, `dateOfBirth`, etc.) or raw email/SSN/PAN regexes are present anywhere in the request body.
  - Computes macro tier, benchmark APR band, and peer percentile strictly from minimized derived buckets.
  - Appends the exact received body + timestamp to an in-memory ring buffer.
- `GET /api/audit-log` — Exposes recent server-received payloads so the UI can prove the server never saw raw sensitive fields.
- `DELETE /api/audit-log` — Resets audit log for clean demo runs.

---

### Browser Client (`client/`)

#### [NEW] [db.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/client/src/storage/db.ts)
**IndexedDB Local Vault & Restricted-Connectivity Queue:**
- `vault` store: Saves user profile and local computation snapshots in the browser (never synced raw).
- `policyCache` store: Caches `/api/policy-bundle` for offline/restricted computation.
- `syncQueue` store: Queues `MinimizedPayload` jobs when offline/restricted, with automatic flush & retry when connectivity returns to `ONLINE`.

#### [NEW] [useDataShadow.ts](file:///C:/Users/ASUS/OneDrive/Desktop/spectov/client/src/hooks/useDataShadow.ts)
Orchestrates the reactive pipeline:
- Listens to `window` `online`/`offline` events + user-controlled connectivity simulator (`ONLINE` / `RESTRICTED` / `OFFLINE`) and `PrivacyMode`.
- Runs `classifyProfile` -> `planExecution` -> `localCompute` -> `minimizePayload` -> `assertMinimizedPayload` -> (`POST /api/evaluate` or `enqueueOfflineJob` + local cached policy evaluation) -> `reconstructResult`.
- Includes an intentional **"Test Firewall Violation"** demo button that attempts to send raw PII through the outbound firewall and catches/displays the blocked transmission error, proving enforcement.

#### [NEW] UI Components (`client/src/components/`)
- `HeaderBar.tsx` — App title, Privacy Mode toggle (`Strict Zero-Trust` vs `Balanced`), Connectivity Simulator (`Online`, `Restricted`, `Offline`), Offline Queue badge, and `Run Pipeline` / `Test Firewall` actions.
- `ProfileVaultPanel.tsx` — Input form with 3 one-click demo personas, live field sensitivity badges (`CRITICAL_PII`, `SENSITIVE`, `DERIVABLE`, `PUBLIC`), and a live free-text PII warning indicator.
- `ExecutionRouterPanel.tsx` — Visualizes each computation task, its chosen target (`LOCAL_ONLY`, `TRANSFORM_THEN_REMOTE`, `OFFLINE_DEFERRED`), reasoning, and a **Raw Local Data vs. Minimized Wire Payload** JSON diff with byte/PII reduction metrics.
- `ReconstructedOutputPanel.tsx` — Displays the personalized reconstructed financial plan alongside a **"Server Audit Proof"** tab showing the exact sanitized payloads recorded by `/api/audit-log`.

---

## Verification Plan

### Automated Tests
1. **Shared Core & Firewall Tests (Vitest):**
   - `shared/src/__tests__/classifier.test.ts`: Verifies schema sensitivity tags and regex detection of emails, phones, and national IDs in free-text fields.
   - `shared/src/__tests__/planner.test.ts`: Verifies routing decisions across `ONLINE`, `RESTRICTED`, and `OFFLINE` states and `STRICT_ZERO_TRUST` vs `BALANCED` modes.
   - `shared/src/__tests__/transformer.test.ts`: Verifies data minimization strips all `CRITICAL_PII` / `SENSITIVE` keys, and confirms `assertMinimizedPayload` throws if raw PII is injected.
   - `shared/src/__tests__/reconstructor.test.ts`: Verifies personalized output reconstruction using only non-PII server policy vectors + local state.
2. **Server API & Firewall Integration Tests (Vitest + Supertest or Node fetch):**
   - `server/src/__tests__/server.test.ts`: Confirms `POST /api/evaluate` succeeds (`200`) with minimized payloads, returns `400` when raw PII fields or regex patterns are sent, and `GET /api/audit-log` contains zero sensitive strings.
3. **Run command:**
   - `npm run test`
   - `npm run build`

### Manual Verification
1. Start the full stack with `npm run dev` and open `http://localhost:5173`.
2. Load a sample persona and click **Run Pipeline**:
   - Confirm sensitive fields are tagged accurately and free-text PII triggers auto-escalation.
   - Inspect the **Wire Diff** and **Server Audit Proof** tab: verify zero raw names, IDs, emails, or exact income numbers appear in the outbound request or server audit log.
   - Confirm the **Reconstructed Output** still displays personalized details (applicant name, exact EMI, exact disposable income).
3. Switch Connectivity to **Offline** (or toggle browser offline):
   - Modify inputs and run again: verify the app remains functional using the cached policy bundle and queues only the minimized payload in IndexedDB.
   - Switch back to **Online**: verify the queued minimized job auto-flushes and updates the server audit log.
4. Click **Test Firewall Violation** and confirm both the client outbound firewall and server inbound firewall block unminimized raw PII.
