'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { post } from '@/lib/client-api';
import { STANDARD_LABELS } from '@/lib/standards';
import { Alert } from './ui';

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (path: string, body?: unknown, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return false;
    setErr('');
    setBusy(true);
    const r = await post(path, body);
    setBusy(false);
    if (!r.ok) {
      setErr(r.error.message);
      return false;
    }
    router.refresh();
    return true;
  };
  return { busy, err, run };
}

/** Approve (all 5 standards must be ticked) or reject a pending verification request (Screen 6 mockup). */
export function DecisionPanel({ requestId, standards }: { requestId: string; standards: string[] }) {
  const { busy, err, run } = useAction();
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState('');
  const all = standards.every((s) => checks[s]);

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="text-xs text-ink-500">
          Tick each one only after you have checked it yourself.
        </legend>
        <ul className="mt-3 divide-y divide-cream-300 border-t border-cream-300">
          {standards.map((s) => {
            const checked = Boolean(checks[s]);
            return (
              <li key={s} className="py-3">
                <label className="flex cursor-pointer items-start gap-3 text-sm text-indigo-950">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setChecks((p) => ({ ...p, [s]: e.target.checked }))}
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition ${
                      checked
                        ? 'border-teal-500 bg-teal-500 text-white'
                        : 'border-cream-400 bg-white'
                    }`}
                    aria-hidden
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <span className={checked ? 'font-medium text-indigo-950' : 'text-ink-700'}>
                    {STANDARD_LABELS[s] ?? s}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div>
        <label htmlFor="d-note" className="sr-only">Note to the owner (needed when you reject)</label>
        <textarea
          id="d-note"
          rows={3}
          placeholder="Note to the owner (needed when you reject)"
          className="input resize-none"
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {err && <Alert>{err}</Alert>}

      <div className="flex gap-2.5">
        <button
          className="btn-turmeric flex-1 py-2.5"
          disabled={busy || !all}
          onClick={() =>
            run(
              `/admin/verification-requests/${requestId}/approve`,
              {
                checklist: Object.fromEntries(standards.map((s) => [s, !!checks[s]])),
                ...(note.trim() ? { note: note.trim() } : {}),
              },
              'Approve and publish this business with a Verified badge?',
            )
          }
        >
          Approve and publish
        </button>
        <button
          className="btn-danger px-5 py-2.5"
          disabled={busy || note.trim().length < 5}
          onClick={() =>
            run(
              `/admin/verification-requests/${requestId}/reject`,
              { note: note.trim() },
              'Reject this request? The vendor will be emailed your note.',
            )
          }
        >
          Reject
        </button>
      </div>

      {!all && (
        <p className="text-[11px] text-ink-500">
          Approve unlocks when all {standards.length} are ticked.
        </p>
      )}
    </div>
  );
}

/** Publish / unpublish / revoke verification. */
export function PublishControls({ businessId, isActive, verified }: { businessId: string; isActive: boolean; verified: boolean }) {
  const { busy, err, run } = useAction();
  const [note, setNote] = useState('');
  return (
    <div className="space-y-3">
      {err && <Alert>{err}</Alert>}
      {!isActive && (
        <button
          className="btn-outline"
          disabled={busy}
          onClick={() =>
            run(
              `/admin/businesses/${businessId}/publish`,
              undefined,
              'Publish this business WITHOUT verification? It will be visible to everyone as not verified.',
            )
          }
        >
          Publish without verification
        </button>
      )}
      {(isActive || verified) && (
        <div className="space-y-2">
          <label htmlFor="pc-note" className="label">Reason (required, saved in the audit log)</label>
          <input id="pc-note" className="input" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {isActive && (
              <button
                className="btn-danger"
                disabled={busy || note.trim().length < 5}
                onClick={() =>
                  run(
                    `/admin/businesses/${businessId}/unpublish`,
                    { note: note.trim() },
                    'Unpublish this business? This also removes its Verified badge.',
                  )
                }
              >
                Unpublish
              </button>
            )}
            {verified && (
              <button
                className="btn-outline"
                disabled={busy || note.trim().length < 5}
                onClick={() =>
                  run(
                    `/admin/businesses/${businessId}/revoke-verification`,
                    { note: note.trim() },
                    'Remove the Verified badge (the business stays published)?',
                  )
                }
              >
                Revoke verification
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ReviewModeration({ reviewId, status }: { reviewId: string; status: 'published' | 'hidden' }) {
  const { busy, err, run } = useAction();
  return (
    <span className="inline-flex items-center gap-2">
      {err && <span className="text-xs text-madder-600">{err}</span>}
      <button
        className="btn-ghost px-2 py-1 text-xs"
        disabled={busy}
        onClick={() => run(`/admin/reviews/${reviewId}/${status === 'published' ? 'hide' : 'unhide'}`)}
      >
        {status === 'published' ? 'Hide' : 'Restore'}
      </button>
    </span>
  );
}

export function UserActions({ id, role, disabled, isMe }: { id: string; role: string; disabled: boolean; isMe: boolean }) {
  const { busy, err, run } = useAction();
  if (isMe) return <span className="text-xs text-ink-500">You</span>;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {err && <span className="text-xs text-madder-600">{err}</span>}
      <button
        className="btn-ghost px-2 py-1 text-xs"
        disabled={busy}
        onClick={() =>
          run(
            `/admin/users/${id}/${disabled ? 'enable' : 'disable'}`,
            undefined,
            disabled ? undefined : 'Disable this account? They will be logged out immediately.',
          )
        }
      >
        {disabled ? 'Enable' : 'Disable'}
      </button>
      {role === 'admin' ? (
        <button
          className="btn-ghost px-2 py-1 text-xs"
          disabled={busy}
          onClick={() => run(`/admin/users/${id}/revoke-admin`, undefined, 'Remove admin access for this person?')}
        >
          Revoke admin
        </button>
      ) : (
        <button
          className="btn-ghost px-2 py-1 text-xs"
          disabled={busy}
          onClick={() =>
            run(
              `/admin/users/${id}/grant-admin`,
              undefined,
              'Give this person FULL admin access? They will be able to verify and publish businesses.',
            )
          }
        >
          Make admin
        </button>
      )}
    </div>
  );
}
