// Developer B
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import { endpoints } from '../../api/endpoints.js';
import { useAsync } from '../../hooks/useApi.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-2xl font-semibold text-slate-800">{value ?? 0}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  );
}

export default function DoctorDashboard() {
  const { loading, data, error, reload } = useAsync(() => api.get(endpoints.dashboard.doctor), []);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  // useAsync stores the Axios response; unwrap response.data (body) then body.data.
  const stats = data?.data?.data || data?.data || {};
  const today = stats.todayAppointments || stats.today || [];
  const followUps = stats.followUpReminders || [];

  return (
    <div className="space-y-6">
      {stats.verificationStatus !== 'Approved' && (
        <div
          role="note"
          className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              Manual Verification Pending ({stats.verificationStatus || 'Pending'})
            </p>
            <p className="mt-1 text-xs text-amber-800 dark:text-amber-200/90">
              All doctor details and your medical license are verified manually by an admin. Complete
              your clinical profile and upload your license document so an admin can review and approve
              your listing. Your profile is only visible in public search once approved.
            </p>
          </div>
          <Link
            to="/doctor/profile"
            className="rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 px-3.5 py-2 text-xs font-semibold"
          >
            {!stats.hasProfile ? 'Complete Profile' : 'Profile & License'}
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Doctor dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Your day and your month in numbers.</p>
        </div>
        <Link
          to="/doctor/appointments"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Manage appointments
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Today's appointments" value={stats.todayCount ?? today.length} />
        <Stat label="Upcoming appointments" value={stats.upcomingCount} />
        <Stat label="Completed this month" value={stats.completedThisMonth} />
        <Stat label="Unique patients seen" value={stats.uniquePatients} />
        <Stat label="Average rating" value={stats.averageRating ?? stats.ratingAverage} />
        <Stat label="Estimated earnings this month" value={`Rs. ${stats.estimatedEarnings ?? stats.monthlyEarnings ?? 0}`} />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-800">Today's schedule</h2>
        {today.length ? (
          <div className="mt-4 space-y-3">
            {today.map((appointment) => (
              <Link
                key={appointment._id}
                to={`/doctor/appointments/${appointment._id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium text-slate-700">{appointment.patient?.name || 'Patient'}</p>
                  <p className="text-sm text-slate-500">{appointment.startTime} - {appointment.endTime}</p>
                </div>
                <StatusBadge status={appointment.status} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState title="No appointments today" description="Enjoy the quiet, or review your upcoming schedule." />
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Follow-up reminders</h2>
            <p className="mt-1 text-sm text-slate-500">Patients scheduled for follow-up in the next 14 days.</p>
          </div>
          <Link to="/doctor/prescriptions" className="text-sm font-medium text-brand-700 hover:underline">
            My prescriptions
          </Link>
        </div>
        {followUps.length ? (
          <div className="mt-4 space-y-3">
            {followUps.map((rx) => (
              <Link
                key={rx._id}
                to={`/prescriptions/${rx._id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium text-slate-700">{rx.patient?.name || 'Patient'}</p>
                  <p className="text-sm text-slate-500">
                    {rx.diagnosis ? `${rx.diagnosis}` : 'Prescription follow-up'}
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                  {rx.followUpDate}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState title="No follow-ups due" description="Prescriptions with a follow-up date in the next 14 days appear here." />
          </div>
        )}
      </section>
    </div>
  );
}
