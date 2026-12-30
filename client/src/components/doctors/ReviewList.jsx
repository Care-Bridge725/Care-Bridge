// Developer B - reusable public review list, embedded in Dev A's DoctorProfile page.
// Owners can edit/delete their own review; admins/superadmins can delete any review.
import { useState } from 'react';
import api from '../../api/axios.js';
import { endpoints } from '../../api/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiMessage, useAsync } from '../../hooks/useApi.js';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import EmptyState from '../common/EmptyState.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import Pagination from '../common/Pagination.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';

export default function ReviewList({ doctorId }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { loading, data, error, reload } = useAsync(
    () => api.get(`${endpoints.doctors.reviews(doctorId)}?page=${page}&limit=5`),
    [doctorId, page],
  );

  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const userId = user?._id || user?.id;
  const isOwner = (review) => {
    const patientId = review.patient?._id || review.patient;
    return Boolean(userId && patientId && String(patientId) === String(userId));
  };

  const startEdit = (review) => {
    setEditingId(review._id);
    setEditRating(review.rating || 5);
    setEditComment(review.comment || '');
  };

  const saveEdit = async (reviewId) => {
    setSaving(true);
    try {
      await api.put(endpoints.reviews.byId(reviewId), {
        rating: Number(editRating),
        comment: editComment.trim(),
      });
      showToast('Review updated', 'success');
      setEditingId(null);
      reload();
    } catch (err) {
      showToast(apiMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(endpoints.reviews.byId(deleteTarget._id));
      showToast('Review deleted', 'success');
      setDeleteTarget(null);
      if ((data?.data?.data?.length || 0) <= 1 && page > 1) {
        setPage(page - 1);
      } else {
        reload();
      }
    } catch (err) {
      showToast(apiMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading reviews..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  // useAsync stores the full Axios response under `data`.
  const payload = data?.data || data || {};
  const reviews = Array.isArray(payload.data) ? payload.data : [];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800">Patient reviews</h3>
        {typeof payload.ratingAverage === 'number' && (
          <span className="text-sm text-slate-500">
            Average {payload.ratingAverage.toFixed(1)} / 5 ({payload.ratingCount ?? reviews.length})
          </span>
        )}
      </div>

      {!reviews.length && (
        <EmptyState title="No reviews yet" description="Be the first to review this doctor." />
      )}

      {reviews.map((review) => (
        <article key={review._id} className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-700">{review.patient?.name || 'Patient'}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                {review.rating} / 5
              </span>
              {isOwner(review) && editingId !== review._id && (
                <button
                  type="button"
                  onClick={() => startEdit(review)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Edit
                </button>
              )}
              {(isOwner(review) || isAdmin) && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(review)}
                  className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Delete
                </button>
              )}
            </div>
          </div>

          {editingId === review._id ? (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600">Rating:</span>
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setEditRating(value)}
                    className={`h-8 w-8 rounded-lg text-xs font-semibold ${
                      editRating === value
                        ? 'bg-amber-500 text-white'
                        : 'border border-slate-300 text-slate-600 hover:bg-amber-50'
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <textarea
                value={editComment}
                onChange={(event) => setEditComment(event.target.value)}
                rows={3}
                maxLength={1000}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Share your experience"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveEdit(review._id)}
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setEditingId(null)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              {review.comment && <p className="mt-2 text-sm text-slate-600">{review.comment}</p>}
              {review.createdAt && (
                <p className="mt-2 text-xs text-slate-400">
                  {new Date(review.createdAt).toLocaleDateString('en-IN')}
                </p>
              )}
            </>
          )}
        </article>
      ))}

      <Pagination pagination={payload.pagination} onChange={setPage} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this review?"
        message="This review will be removed and the doctor's average rating will be recalculated."
        confirmLabel="Delete review"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
