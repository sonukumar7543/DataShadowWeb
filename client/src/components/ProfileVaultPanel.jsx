import { useMemo, useState } from 'react';
import {
  analyzeArbitraryInput,
  DEMO_PERSONAS,
  PLAYGROUND_PRESETS,
} from '@datashadow/shared';
import {
  AlertTriangle,
  Code2,
  Database,
  Shield,
  Sparkles,
  UserCheck,
} from 'lucide-react';

const SENSITIVITY_BADGE = {
  CRITICAL_PII: {
    label: 'Never Shared',
    style: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
  SENSITIVE: {
    label: 'Local Math Only',
    style: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  DERIVABLE: {
    label: 'Sent as Range',
    style: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  },
  PUBLIC: {
    label: 'Public Info',
    style: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
};

function FieldBadge({ info }) {
  const badge = SENSITIVITY_BADGE[info.effectiveSensitivity];
  return (
    <div className="flex items-center gap-1.5">
      {info.escalated && (
        <span
          title={info.reason}
          className="inline-flex items-center gap-0.5 rounded border border-rose-400/50 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200"
        >
          <AlertTriangle className="h-2.5 w-2.5" />
          Auto-Protected
        </span>
      )}
      <span
        title={`${info.effectiveSensitivity}: ${info.reason}`}
        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.style}`}
      >
        {badge.label}
      </span>
    </div>
  );
}

export function ProfileVaultPanel({
  profile,
  classified,
  activePersonaId,
  onSelectPersona,
  onChangeProfile,
  vaultMeta,
}) {
  const [panelTab, setPanelTab] = useState('PROFILE');
  const [playgroundText, setPlaygroundText] = useState(PLAYGROUND_PRESETS[0].content);
  const playgroundAnalysis = useMemo(
    () => analyzeArbitraryInput(playgroundText),
    [playgroundText],
  );
  const updateField = (key, value) => {
    onChangeProfile({ ...profile, [key]: value });
  };

  const allDetectedPatterns = Object.values(classified).flatMap((field) =>
    field.detectedPatterns.map((p) => ({
      fieldName: field.field,
      ...p,
    })),
  );

  const notesMatches = classified.rawExpenseNotes.detectedPatterns;

  return (
    <section className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/65 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-rose-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              1. Your Private Details
            </h2>
            <p className="text-[11px] text-slate-400">
              Stays on your device — tagged automatically for privacy
            </p>
          </div>
        </div>
        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5">
          <button
            type="button"
            onClick={() => setPanelTab('PROFILE')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              panelTab === 'PROFILE'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            My Details
          </button>
          <button
            type="button"
            onClick={() => setPanelTab('PLAYGROUND')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              panelTab === 'PLAYGROUND'
                ? 'bg-sky-500/20 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="h-3 w-3" />
            Try Any Text
          </button>
        </div>
      </div>

      {panelTab === 'PLAYGROUND' ? (
        <div className="space-y-3 p-4">
          <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-3 text-xs leading-relaxed text-slate-300">
            Paste <strong>any JSON or normal text</strong> (medical notes, HR salaries, support
            tickets) to see how DataShadow spots private info and removes it automatically.
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PLAYGROUND_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPlaygroundText(preset.content)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-500/50 hover:text-sky-300"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <textarea
            rows={7}
            value={playgroundText}
            onChange={(e) => setPlaygroundText(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-[11px] text-slate-100 focus:border-sky-500 focus:outline-none"
          />

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
              <div className="text-[10px] text-slate-400">Input Format</div>
              <div className="text-xs font-semibold text-sky-300">
                {playgroundAnalysis.mode === 'JSON_OBJECT' ? 'JSON Data' : 'Plain Text'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
              <div className="text-[10px] text-slate-400">Private Items Hidden</div>
              <div className="text-xs font-semibold text-rose-300">
                {playgroundAnalysis.strippedCount}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
              <div className="text-[10px] text-slate-400">Private Leaks Left</div>
              <div className="text-xs font-semibold text-emerald-300">
                {playgroundAnalysis.remainingPatternsInOutbound}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-300">
              How Each Field Was Handled
            </div>
            <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
              {playgroundAnalysis.classifications.map((item) => {
                const badge = SENSITIVITY_BADGE[item.sensitivity];
                return (
                  <div
                    key={item.field}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="truncate font-mono text-slate-200">{item.field}</span>
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.style}`}>
                        {badge.label}
                      </span>
                      <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {item.executionTarget === 'LOCAL_ONLY' ? 'Kept Local' : 'Safe to Send'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-emerald-300">
              <span>Safe Version Ready to Send</span>
              <span className="font-mono text-[10px] text-slate-400">
                {playgroundAnalysis.rawBytes}B → {playgroundAnalysis.outboundBytes}B
              </span>
            </div>
            <pre className="max-h-48 overflow-auto rounded-xl border border-emerald-500/30 bg-slate-950 p-2.5 font-mono text-[10px] text-emerald-200">
              {JSON.stringify(playgroundAnalysis.minimizedOutput, null, 2)}
            </pre>
          </div>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          {vaultMeta && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-3 py-2 text-[11px]">
              <span className="font-medium text-emerald-200">
                {vaultMeta.encrypted
                  ? 'Saved securely in your browser (Encrypted)'
                  : 'Kept privately in browser memory'}
              </span>
              <span className="font-mono text-[10px] text-emerald-300">
                {vaultMeta.algorithm}
              </span>
            </div>
          )}

          {/* Sample People */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                Choose a Sample Person
              </span>
              <span className="text-[11px] text-slate-400">
                {allDetectedPatterns.length} private items spotted
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {DEMO_PERSONAS.map((persona) => {
                const active = persona.id === activePersonaId;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => onSelectPersona(persona.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      active
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-100">{persona.title}</div>
                    <div className="text-[11px] text-slate-400">{persona.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Identity */}
          <div className="space-y-2.5 rounded-xl border border-rose-500/20 bg-slate-950/60 p-3">
            <div>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                <Shield className="h-3.5 w-3.5" />
                Personal Identity (Never Sent to Server)
              </span>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Used only in your browser to greet you and build an anonymous session ID.
              </p>
            </div>

            <div className="space-y-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Full Name</label>
                  <FieldBadge info={classified.fullName} />
                </div>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] text-slate-300">Govt ID (PAN/SSN)</label>
                    <FieldBadge info={classified.governmentId} />
                  </div>
                  <input
                    type="text"
                    value={profile.governmentId}
                    onChange={(e) => updateField('governmentId', e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] text-slate-300">Phone</label>
                    <FieldBadge info={classified.phone} />
                  </div>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Email</label>
                  <FieldBadge info={classified.email} />
                </div>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Home Address</label>
                  <FieldBadge info={classified.exactAddress} />
                </div>
                <input
                  type="text"
                  value={profile.exactAddress}
                  onChange={(e) => updateField('exactAddress', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Money & Notes */}
          <div className="space-y-2.5 rounded-xl border border-amber-500/20 bg-slate-950/60 p-3">
            <div>
              <span className="block text-xs font-semibold text-amber-300">
                Income, Debt &amp; Savings (Calculated on Your Device)
              </span>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Exact figures stay local — only coarse ranges (e.g. &ldquo;Low Debt&rdquo;) leave.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Monthly Income</label>
                  <FieldBadge info={classified.exactMonthlyIncome} />
                </div>
                <input
                  type="number"
                  min={1}
                  value={profile.exactMonthlyIncome}
                  onChange={(e) =>
                    updateField('exactMonthlyIncome', Math.max(1, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Monthly Debt</label>
                  <FieldBadge info={classified.exactMonthlyDebt} />
                </div>
                <input
                  type="number"
                  min={0}
                  value={profile.exactMonthlyDebt}
                  onChange={(e) =>
                    updateField('exactMonthlyDebt', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Total Savings</label>
                  <FieldBadge info={classified.exactSavingsBalance} />
                </div>
                <input
                  type="number"
                  min={0}
                  value={profile.exactSavingsBalance}
                  onChange={(e) =>
                    updateField('exactSavingsBalance', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Date of Birth</label>
                  <FieldBadge info={classified.dateOfBirth} />
                </div>
                <input
                  type="date"
                  value={profile.dateOfBirth}
                  onChange={(e) => updateField('dateOfBirth', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] text-slate-300">
                  Personal Notes (Live Privacy Scanner)
                </label>
                <FieldBadge info={classified.rawExpenseNotes} />
              </div>
              <textarea
                rows={2}
                value={profile.rawExpenseNotes}
                onChange={(e) => updateField('rawExpenseNotes', e.target.value)}
                placeholder="Try typing an email, phone number, SSN, or PAN..."
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
              {notesMatches.length > 0 && (
                <div className="mt-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-[11px] text-rose-200">
                  <div className="flex items-center gap-1 font-semibold">
                    <Sparkles className="h-3 w-3 text-rose-400" />
                    Spotted {notesMatches.length} private item
                    {notesMatches.length === 1 ? '' : 's'} in your notes (auto-hidden):
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {notesMatches.map((m, idx) => (
                      <span
                        key={`${m.rule}-${idx}`}
                        className="rounded border border-rose-500/30 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px]"
                      >
                        {m.label}: {m.redactedSample}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Loan Parameters */}
          <div className="space-y-2.5 rounded-xl border border-sky-500/20 bg-slate-950/60 p-3">
            <div>
              <span className="block text-xs font-semibold text-sky-300">
                Loan Request Details (Sent as Safe Ranges)
              </span>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Exact loan amount stays on your device; only its general size bracket is shared.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Loan Amount</label>
                  <FieldBadge info={classified.requestedLoanAmount} />
                </div>
                <input
                  type="number"
                  min={100}
                  value={profile.requestedLoanAmount}
                  onChange={(e) =>
                    updateField('requestedLoanAmount', Math.max(100, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Months to Repay</label>
                  <FieldBadge info={classified.loanTenureMonths} />
                </div>
                <input
                  type="number"
                  min={6}
                  max={360}
                  value={profile.loanTenureMonths}
                  onChange={(e) =>
                    updateField('loanTenureMonths', Math.max(6, Number(e.target.value) || 12))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Job Type</label>
                  <FieldBadge info={classified.employmentType} />
                </div>
                <select
                  value={profile.employmentType}
                  onChange={(e) => updateField('employmentType', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="SALARIED">Salaried</option>
                  <option value="SELF_EMPLOYED">Self-Employed</option>
                  <option value="CONTRACTOR">Contractor</option>
                  <option value="STUDENT">Student</option>
                  <option value="RETIRED">Retired</option>
                </select>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Dependents</label>
                  <FieldBadge info={classified.dependentsCount} />
                </div>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={profile.dependentsCount}
                  onChange={(e) =>
                    updateField('dependentsCount', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Currency</label>
                  <FieldBadge info={classified.currency} />
                </div>
                <select
                  value={profile.currency}
                  onChange={(e) => updateField('currency', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] text-slate-300">Region Code</label>
                  <FieldBadge info={classified.regionCode} />
                </div>
                <input
                  type="text"
                  value={profile.regionCode}
                  onChange={(e) => updateField('regionCode', e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
