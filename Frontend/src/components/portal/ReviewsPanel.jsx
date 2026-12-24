import { Check, Star, Trash2, X } from 'lucide-react'
import { apiRequest } from '../../lib/api.js'

export default function ReviewsPanel({ reviews, isClient, onReload, onError, onNotice }) {
  async function moderate(reviewId, status) {
    onError('')
    onNotice('')
    try {
      await apiRequest(`/api/portal/reviews/${reviewId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      onNotice(`Review marked ${status}.`)
      await onReload()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not moderate review.')
    }
  }

  async function removeReview(reviewId) {
    if (!window.confirm('Delete this review permanently?')) return
    onError('')
    onNotice('')
    try {
      await apiRequest(`/api/portal/reviews/${reviewId}`, { method: 'DELETE' })
      onNotice('Review deleted.')
      await onReload()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not delete review.')
    }
  }

  return (
    <section className="portal-panel">
      <div className="portal-panel-heading">
        <div>
          <span className="section-kicker"><span>{isClient ? 'Your feedback' : 'Moderation queue'}</span></span>
          <h2>{isClient ? 'Your reviews' : 'Client reviews'}</h2>
        </div>
        <Star size={19} />
      </div>

      {reviews.length ? (
        <div className="review-admin-list">
          {reviews.map((review) => (
            <article className="review-admin-card" key={review._id}>
              <div>
                <div className="request-title-row">
                  <h3>{review.title}</h3>
                  <span className={`review-status review-status-${review.status}`}>{review.status}</span>
                </div>
                <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={13} fill={n <= review.rating ? '#f59e0b' : 'none'} color={n <= review.rating ? '#f59e0b' : '#cbd5e1'} />
                  ))}
                </div>
                <p>{review.comment}</p>
                <div className="request-meta">
                  <span>{review.authorName}</span>
                  {review.service && <span>{review.service}</span>}
                  {review.project?.title && <span>Project: {review.project.title}</span>}
                </div>
              </div>
              {!isClient && (
                <div className="row-actions">
                  {review.status !== 'approved' && (
                    <button className="button button-primary button-compact" type="button" onClick={() => moderate(review._id, 'approved')}>
                      <Check size={13} /> Approve
                    </button>
                  )}
                  {review.status !== 'rejected' && (
                    <button className="button button-outline button-compact" type="button" onClick={() => moderate(review._id, 'rejected')}>
                      <X size={13} /> Reject
                    </button>
                  )}
                  <button className="icon-button icon-button-danger" type="button" onClick={() => removeReview(review._id)} aria-label="Delete review">
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="portal-empty">
          {isClient
            ? 'You can leave a review from inside any completed project workspace.'
            : 'No client reviews have been submitted yet.'}
        </p>
      )}
    </section>
  )
}
