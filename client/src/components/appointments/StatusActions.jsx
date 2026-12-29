// Developer B - doctor lifecycle actions and patient cancellation.
import { useState } from 'react';
import api from '../../api/axios.js';
import { endpoints } from '../../api/endpoints.js';
import { apiMessage } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';

const ACTION_LABELS = {
  confirm: 'Confirm appointment',
  complete: 'Mark completed',
  noShow: 'Mark no-show',
  cancel: 'Cancel appointment',
};

export default function StatusActions({ appointment, role, onChanged }) {
  const { showToast } = useToast();
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const status = appointment.status;
  const isDoctor = role === 'doctor';
  const canConfirm = isDoctor && status === 'Booked';
  const canComplete = isDoctor && status === 'Confirmed';
  const canNoShow = isDoctor && status === 'Confirmed';
  const canCancel = ['Booked', 'Confirmed'].includes(status);

  if (!canConfirm && !canComplete && !canNoShow && !canCancel) return null;

  const closeDialog = () => {
    if (busy) return;
    setAction(null);
    setReason('');
  };

  const submit = async () => {
    if (!action) return;
    // BR5: a reason is mandatory for doctor cancellation and optional for patient cancellation.
    if (action === 'cancel' && isDoctor && !reason.trim()) {
      showToast('A cancellation reason is required', 'error');
      return;
    }
    setBusy(true);
    try {
      const url = endpoints.appointments[action](appointment._id);
      const body =
        action === 'cancel' && reason.trim() ? { reason: reason.trim() } : {};
      await api.patch(url, body);
      showToast(`${ACTION_LABELS[action]} done`, 'success');
      setAction(null);
      setReason('');
      await onChanged?.();
    } catch (error) {
      showToast(apiMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const available = [
    canConfirm && { key: 'confirm', label: 'Confirm', style: 'bg-emerald-600 hover:bg-emerald-700' },
    canComplete && { key: 'complete', label: 'Complete', style: 'bg-brand-600 hover:bg-brand-700' },
    canNoShow && { key: 'noShow', label: 'No-show', style: 'bg-amber-600 hover:bg-amber-700' },
    canCancel && { key: 'cancel', label: 'Cancel', style: 'bg-rose-600 hover:bg-rose-700' },
  ].filter(Boolean);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {available.map(({ key, label, style }) => (
          <button
            key={key}
            type="button"
            onClick={() => setAction(key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${style}`}
          >
            {label}
          </button>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(action)}
        title={action ? ACTION_LABELS[action] : ''}
        message={
          action === 'cancel'
            ? isDoctor
              ? 'Please provide a reason for cancelling. This action cannot be undone.'
              : 'You can cancel at least 2 hours before the appointment start time. This action cannot be undone.'
            : 'This will update the appointment status. Continue?'
        }
        confirmLabel={action ? ACTION_LABELS[action] : 'Confirm'}
        danger={action === 'cancel'}
        busy={busy}
        onCancel={closeDialog}
        onConfirm={submit}
      >
        {action === 'cancel' && (
          <div>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              placeholder={isDoctor ? 'Cancellation reason (required)' : 'Cancellation reason (optional)'}
              className="mt-3 w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
            {!isDoctor && <p className="mt-1 text-xs text-slate-500">Reason is optional for patients.</p>}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
