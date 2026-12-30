// Developer B - write, edit or delete a review for one appointment.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios.js';
import { endpoints } from '../../api/endpoints.js';
import { apiMessage } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';

export default function WriteReview() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [existingId, setExistingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');

    api
      .get(endpoints.appointments.review(appointmentId))
      .then(({ data }) => {
        if (!active) return;
        const review = data?.data || null;
        if (review?._id) {
          setExistingId(review._id);
          setRating(review.rating || 5);
          setComment(review.comment || '');
        } else {
          setExistingId(null);
          setRating(5);
          setComment('');
        }
      })
      .catch((error) => {
        if (active) setLoadError(apiMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appointmentId]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = { rating: Number(rating), comment: comment.trim() };
      if (existingId) {
        await api.put(endpoints.reviews.byId(existingId), payload);
        showToast('Review updated', 'success');
      } else {
        await api.post(endpoints.appointments.review(appointmentId), payload);
        showToast('Thank you for your review', 'success');
      }
      navigate(`/patient/appointments/${appointmentId}`);
    } catch (error) {
      showToast(apiMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!existingId) return;
    setBusy(true);
    try {
      await api.delete(endpoints.reviews.byId(existingId));
      showToast('Review deleted', 'success');
      setConfirmDelete(false);
      navigate(`/patient/appointments/${appointmentId}`);
    } catch (error) {
      showToast(apiMessage(error), 'error');
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading review..." />;
  if (loadError) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <ErrorMessage message={loadError} />
        <Link to="/patient/appointments" className="text-sm font-medium text-brand-700 hover:underline">
          ← Back to my appointments
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <Link
        to={`/patient/appointments/${appointmentId}`}
        className="text-sm font-medium text-brand-700 hover:underline"
      >
        ← Back to appointment
      </Link>
      <h1 className="mt-2 text-2xl font-semibold text-slate-800">
        {existingId ? 'Edit your review' : 'Review your doctor'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">Only available for completed appointments.</p>

      <form onSubmit={submit} className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <span className="mb-2 block text-sm font-medium text-slate-700">Rating</span>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className={`h-10 w-10 rounded-lg text-sm font-semibold ${
                  rating === value
                    ? 'bg-amber-500 text-white'
                    : 'border border-slate-300 text-slate-600 hover:bg-amber-50'
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Comment (optional)</span>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={4}
            maxLength={1000}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Share your experience"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {busy ? 'Submitting...' : existingId ? 'Update review' : 'Submit review'}
            </button>
            {existingId && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className="rounded-lg border border-rose-300 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                Delete review
              </button>
            )}
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this review?"
        message="Your rating and comment will be removed and the doctor's average rating will be recalculated."
        confirmLabel="Delete review"
        busy={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </div>
  );
}
