// Developer B
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/axios.js';
import { endpoints } from '../../api/endpoints.js';
import { apiMessage, useAsync } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { unwrapList, unwrapPayload } from '../../utils/query.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import StatusActions from '../../components/appointments/StatusActions.jsx';
import RecordAttachChecklist from '../../components/appointments/RecordAttachChecklist.jsx';
import RecordCard from '../../components/records/RecordCard.jsx';

export default function AppointmentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [selectedRecords, setSelectedRecords] = useState([]);
  const [sharing, setSharing] = useState(false);
  const [confirmDeleteReview, setConfirmDeleteReview] = useState(false);
  const [deletingReview, setDeletingReview] = useState(false);

  const { loading, data, error, reload } = useAsync(
    () => api.get(endpoints.appointments.byId(id)),
    [id],
  );

  const appointment = unwrapPayload(data);
  const status = appointment?.status;
  const isDoctor = user?.role === 'doctor';
  const canAttach = !isDoctor && ['Booked', 'Confirmed'].includes(status);
  const isCompleted = status === 'Completed';

  const sharedRecordsList = (appointment?.sharedRecords || []).filter(
    (record) => record && typeof record === 'object' && record._id,
  );
  const attachedIdsKey = sharedRecordsList.map((record) => record._id).join(',');

  // Pre-select already attached records so the patient can review or update the selection.
  useEffect(() => {
    setSelectedRecords(attachedIdsKey ? attachedIdsKey.split(',') : []);
  }, [attachedIdsKey]);

  const recordsRequestForPatient = useAsync(
    async () => {
      if (!canAttach) return [];
      const response = await api.get(`${endpoints.records.my}?page=1&limit=50`);
      return unwrapList(response).items;
    },
    [canAttach],
  );

  const prescriptionRequest = useAsync(
    async () => {
      if (!isCompleted) return null;
      const response = await api.get(endpoints.appointments.prescription(id));
      return response.data?.data || null;
    },
    [id, isCompleted],
  );

  const reviewRequest = useAsync(
    async () => {
      if (!isCompleted) return null;
      const response = await api.get(endpoints.appointments.review(id));
      return response.data?.data || null;
    },
    [id, isCompleted],
  );

  const share = async () => {
    setSharing(true);
    try {
      await api.patch(endpoints.appointments.shareRecords(id), { records: selectedRecords });
      showToast('Records shared with the doctor', 'success');
      reload();
    } catch (shareError) {
      showToast(apiMessage(shareError), 'error');
    } finally {
      setSharing(false);
    }
  };

  const deleteReview = async () => {
    const review = reviewRequest.data;
    if (!review?._id) return;
    setDeletingReview(true);
    try {
      await api.delete(endpoints.reviews.byId(review._id));
      showToast('Review deleted', 'success');
      setConfirmDeleteReview(false);
      reviewRequest.reload();
    } catch (deleteError) {
      showToast(apiMessage(deleteError), 'error');
    } finally {
      setDeletingReview(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading appointment..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;
  if (!appointment) return <ErrorMessage message="Appointment not found" />;

  const prescription = prescriptionRequest.data;
  const review = reviewRequest.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/patient/appointments" className="text-sm font-medium text-brand-700 hover:underline">
            ← Back to my appointments
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-slate-800">Appointment detail</h1>
          <p className="mt-1 text-sm text-slate-500">
            {appointment.date} · {appointment.startTime} - {appointment.endTime}
          </p>
        </div>
        <StatusBadge status={appointment.status} />
      </div>

      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 text-sm">
        <p><span className="font-medium text-slate-700">Patient:</span> {appointment.patient?.name || appointment.patientName || '-'}</p>
        <p><span className="font-medium text-slate-700">Doctor:</span> {appointment.doctor?.user?.name || appointment.doctorName || '-'}</p>
        <p><span className="font-medium text-slate-700">Fee:</span> Rs. {appointment.fee}</p>
        {appointment.reason && <p><span className="font-medium text-slate-700">Reason:</span> {appointment.reason}</p>}
        {appointment.cancelReason && (
          <p><span className="font-medium text-slate-700">Cancelled:</span> {appointment.cancelReason}</p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-800">Actions</h2>
        <div className="mt-3">
          <StatusActions
            appointment={appointment}
            role={user?.role}
            onChanged={() => reload()}
          />
        </div>

        {isCompleted && (
          <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-700">Prescription</h3>
              {prescriptionRequest.loading ? (
                <p className="mt-1 text-xs text-slate-500">Checking prescription...</p>
              ) : prescription?._id ? (
                <Link
                  to={`/prescriptions/${prescription._id}`}
                  className="mt-2 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  View prescription
                </Link>
              ) : (
                <p className="mt-1 text-xs text-slate-500">No prescription has been added by the doctor yet.</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-700">Your review</h3>
              {reviewRequest.loading ? (
                <p className="mt-1 text-xs text-slate-500">Checking review...</p>
              ) : review?._id ? (
                <div className="mt-2 rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                      {review.rating} / 5
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/patient/reviews/${id}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit review
                      </Link>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteReview(true)}
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        Delete review
                      </button>
                    </div>
                  </div>
                  {review.comment && <p className="mt-2 text-sm text-slate-600">{review.comment}</p>}
                </div>
              ) : (
                <Link
                  to={`/patient/reviews/${id}`}
                  className="mt-2 inline-block rounded-lg border border-brand-200 px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
                >
                  Write a review
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      {canAttach && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-800">Attach records</h2>
          <p className="mt-1 text-xs text-slate-500">
            Only records attached here are visible to this doctor for this appointment.
          </p>
          <div className="mt-3">
            {recordsRequestForPatient.loading && <LoadingSpinner label="Loading records..." />}
            {recordsRequestForPatient.error ? (
              <ErrorMessage message={recordsRequestForPatient.error} onRetry={recordsRequestForPatient.reload} />
            ) : (
              <RecordAttachChecklist
                records={recordsRequestForPatient.data || []}
                selectedIds={selectedRecords}
                onChange={setSelectedRecords}
              />
            )}
          </div>
          <button
            type="button"
            onClick={share}
            disabled={sharing || recordsRequestForPatient.loading}
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {sharing ? 'Sharing...' : 'Save shared records'}
          </button>
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-800">Shared records</h2>
        <div className="mt-3 space-y-3">
          {!sharedRecordsList.length && (
            <p className="text-sm text-slate-500">No records attached to this appointment.</p>
          )}
          {sharedRecordsList.map((record) => (
            <RecordCard key={record._id} record={record} canDelete={false} />
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmDeleteReview}
        title="Delete your review?"
        message="Your rating and comment will be removed and the doctor's average rating will be recalculated."
        confirmLabel="Delete review"
        busy={deletingReview}
        onCancel={() => setConfirmDeleteReview(false)}
        onConfirm={deleteReview}
      />
    </div>
  );
}
