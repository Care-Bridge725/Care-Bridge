// Developer B - prescriptions written by the logged-in doctor (paginated).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import { endpoints } from '../../api/endpoints.js';
import { useAsync } from '../../hooks/useApi.js';
import { buildQuery, unwrapList } from '../../utils/query.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Pagination from '../../components/common/Pagination.jsx';

export default function DoctorPrescriptions() {
  const [page, setPage] = useState(1);
  const { loading, data, error, reload } = useAsync(
    () => api.get(`${endpoints.prescriptions.my}${buildQuery({ page, limit: 10 })}`),
    [page],
  );
  const { items, pagination } = unwrapList(data);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">My prescriptions</h1>
        <p className="mt-1 text-sm text-slate-500">Prescriptions you have written for your patients.</p>
      </div>

      {loading && <LoadingSpinner label="Loading prescriptions..." />}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {!loading && !error && !items.length && (
        <EmptyState
          title="No prescriptions written yet"
          description="Complete an appointment and write a prescription for it."
          action={
            <Link
              to="/doctor/appointments"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              View appointments
            </Link>
          }
        />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((prescription) => {
          const appointmentId = prescription.appointment?._id || prescription.appointment;
          const visitDate =
            prescription.appointment?.date ||
            (prescription.createdAt ? String(prescription.createdAt).slice(0, 10) : '');

          return (
            <article key={prescription._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-semibold text-slate-800">{prescription.diagnosis || 'Prescription'}</h2>
                {visitDate && <span className="text-xs text-slate-500">{visitDate}</span>}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Patient: {prescription.patient?.name || '-'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {prescription.medicines?.length || 0} medicine(s)
                {prescription.followUpDate ? ` · Follow-up: ${String(prescription.followUpDate).slice(0, 10)}` : ''}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={`/prescriptions/${prescription._id}`}
                  className="rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-100"
                >
                  View / Print
                </Link>
                {appointmentId && (
                  <Link
                    to={`/doctor/prescription/${appointmentId}?prescriptionId=${prescription._id}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <Pagination pagination={pagination} onChange={setPage} />
    </div>
  );
}
