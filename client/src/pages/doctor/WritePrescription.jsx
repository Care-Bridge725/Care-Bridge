// Developer B
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import PrescriptionForm from '../../components/prescriptions/PrescriptionForm.jsx';

export default function WritePrescription() {
  const { appointmentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const prescriptionId = searchParams.get('prescriptionId') || undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          to={`/doctor/appointments/${appointmentId}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to appointment
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-800">
          {prescriptionId ? 'Edit prescription' : 'Prescription'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Available only for completed appointments. One prescription per appointment.
        </p>
      </div>
      <PrescriptionForm
        appointmentId={appointmentId}
        prescriptionId={prescriptionId}
        onSaved={() => navigate(`/doctor/appointments/${appointmentId}`)}
      />
    </div>
  );
}
