import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, Circle, Pencil, Plus, Send, ShieldCheck, Star, Trash2, X } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import InvoicesPanel from '../components/portal/InvoicesPanel.jsx'
import useAuth from '../context/useAuth.js'
import { apiRequest } from '../lib/api.js'

const projectStatuses = ['planning', 'in-progress', 'on-hold', 'completed', 'cancelled']
const milestoneStatuses = ['pending', 'in-progress', 'completed']

function readableStatus(status) {
  return String(status || '').replace('-', ' ')
}

function shortDate(value) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'No due date'
}

export default function ProjectWorkspace() {
  const { projectId } = useParams()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [updates, setUpdates] = useState([])
  const [invoices, setInvoices] = useState([])
  const [reviews, setReviews] = useState([])
  const [loadedProjectId, setLoadedProjectId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [milestoneForm, setMilestoneForm] = useState({ title: '', description: '', dueDate: '' })
  const [editingDetails, setEditingDetails] = useState(false)
  const [detailsForm, setDetailsForm] = useState({ title: '', summary: '' })
  const [message, setMessage] = useState('')
  const [visibility, setVisibility] = useState('client')
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' })
  const [submitting, setSubmitting] = useState(false)

  const loadProject = useCallback(async () => {
    try {
      const results = await Promise.all([
        apiRequest(`/api/portal/projects/${projectId}`),
        apiRequest(`/api/portal/projects/${projectId}/updates`),
        apiRequest(`/api/portal/invoices?projectId=${projectId}`),
        apiRequest('/api/portal/reviews'),
      ])
      setProject(results[0].project)
      setDetailsForm({ title: results[0].project.title, summary: results[0].project.summary })
      setUpdates(results[1].updates || [])
      setInvoices(results[2].invoices || [])
      setReviews(results[3].reviews || [])
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'We could not load this project.')
    } finally {
      setLoadedProjectId(projectId)
    }
  }, [projectId])

  // Loading this route requires synchronizing the visible workspace with the API.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    loadProject()
  }, [loadProject])

  async function updateProject(changes) {
    setError('')
    setNotice('')
    try {
      const result = await apiRequest(`/api/portal/projects/${projectId}`, {
        method: 'PATCH',
        body: JSON.stringify(changes),
      })
      setProject(result.project)
      setDetailsForm({ title: result.project.title, summary: result.project.summary })
      setEditingDetails(false)
      setNotice('Project details updated.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Project details could not be updated.')
    }
  }

  async function addMilestone(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const result = await apiRequest(`/api/portal/projects/${projectId}/milestones`, {
        method: 'POST',
        body: JSON.stringify(milestoneForm),
      })
      setProject(result.project)
      setMilestoneForm({ title: '', description: '', dueDate: '' })
      setNotice('Milestone added to the project plan.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The milestone could not be added.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateMilestone(milestoneId, status) {
    setError('')
    try {
      const result = await apiRequest(`/api/portal/projects/${projectId}/milestones/${milestoneId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setProject(result.project)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The milestone status could not be updated.')
    }
  }

  async function deleteMilestone(milestoneId, title) {
    if (!window.confirm(`Remove milestone "${title}"?`)) return
    setError('')
    try {
      const result = await apiRequest(`/api/portal/projects/${projectId}/milestones/${milestoneId}`, {
        method: 'DELETE',
      })
      setProject(result.project)
      setNotice('Milestone removed.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The milestone could not be deleted.')
    }
  }

  async function postUpdate(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const result = await apiRequest(`/api/portal/projects/${projectId}/updates`, {
        method: 'POST',
        body: JSON.stringify({ message, visibility }),
      })
      setUpdates((current) => [...current, result.update])
      setMessage('')
      setNotice(visibility === 'team' ? 'Private admin note posted.' : 'Project update posted.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Your update could not be posted.')
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteUpdate(updateId) {
    if (!window.confirm('Delete this message?')) return
    setError('')
    try {
      await apiRequest(`/api/portal/projects/${projectId}/updates/${updateId}`, { method: 'DELETE' })
      setUpdates((current) => current.filter((item) => item._id !== updateId))
      setNotice('Message deleted.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete update.')
    }
  }

  async function submitReview(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      await apiRequest('/api/portal/reviews', {
        method: 'POST',
        body: JSON.stringify({ projectId, ...reviewForm }),
      })
      setReviewForm({ rating: 5, title: '', comment: '' })
      setNotice('Thank you! Your review has been submitted for approval.')
      await loadProject()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not submit your review.')
    } finally {
      setSubmitting(false)
    }
  }

  const loading = loadedProjectId !== projectId
  const isClient = user.role === 'client'
  const completedMilestones = project?.milestones.filter((milestone) => milestone.status === 'completed').length || 0
  const progressPct = project?.milestones.length ? Math.round((completedMilestones / project.milestones.length) * 100) : 0
  const existingReview = reviews.find((review) => (review.project?._id || review.project) === projectId)

  if (loading) return <div className="portal-loading">Opening project workspace…</div>
  if (!project) {
    return (
      <section className="project-empty-page">
        <div className="container">
          <Link className="back-link back-link-dark" to="/portal"><ArrowLeft size={15} /> Back to workspace</Link>
          <h1>Project unavailable</h1>
          <p>{error || 'This project could not be found or you do not have access to it.'}</p>
        </div>
      </section>
    )
  }

  return (
    <>
      <section className="project-detail-hero">
        <div className="container project-detail-hero-inner">
          <Link className="back-link" to="/portal"><ArrowLeft size={15} /> Back to workspace</Link>
          <div className="project-detail-title">
            <div>
              <span className="eyebrow eyebrow-light"><BriefcaseBusiness size={14} /> {project.service}</span>
              <h1>{project.title}</h1>
              <p>{isClient ? 'Your project plan, progress, quotes, and conversation with the Duo Studio team.' : `Client: ${project.client?.name || 'Client account'} · ${project.client?.email || ''}`}</p>
            </div>
            <span className={`project-status project-status-${project.status}`}>{readableStatus(project.status)}</span>
          </div>
          <div className="project-progress-summary">
            <span><Check size={15} /> {completedMilestones} of {project.milestones.length} milestones complete ({progressPct}%)</span>
            <span>Last updated {shortDate(project.updatedAt)}</span>
          </div>
          <div className="hero-progress-bar" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="hero-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </section>

      <section className="project-detail-content">
        <div className="container">
          {error && <p className="form-status error" role="alert">{error}</p>}
          {notice && <p className="form-status success" role="status">{notice}</p>}

          <div className="project-detail-grid">
            <section className="portal-panel project-milestones-panel">
              <div className="portal-panel-heading">
                <div><span className="section-kicker"><span>Delivery plan</span></span><h2>Project milestones</h2></div>
                <span className="project-milestone-count">{completedMilestones}/{project.milestones.length}</span>
              </div>
              {project.milestones.length ? (
                <div className="milestone-list">
                  {project.milestones.map((milestone, index) => (
                    <article className="milestone-item" key={milestone._id}>
                      <span className={`milestone-marker${milestone.status === 'completed' ? ' is-complete' : ''}`}>{milestone.status === 'completed' ? <Check size={14} /> : <Circle size={12} />}</span>
                      <div className="milestone-copy">
                        <div className="milestone-title-row">
                          <strong><span>{String(index + 1).padStart(2, '0')}</span> {milestone.title}</strong>
                          <small>{shortDate(milestone.dueDate)}</small>
                        </div>
                        {milestone.description && <p>{milestone.description}</p>}
                        {isClient ? (
                          <span className={`milestone-status milestone-${milestone.status}`}>{readableStatus(milestone.status)}</span>
                        ) : (
                          <div className="milestone-actions-row">
                            <label className="milestone-status-control">
                              <span className="sr-only">Milestone status</span>
                              <select value={milestone.status} onChange={(event) => updateMilestone(milestone._id, event.target.value)}>
                                {milestoneStatuses.map((status) => <option value={status} key={status}>{readableStatus(status)}</option>)}
                              </select>
                            </label>
                            <button className="icon-button icon-button-danger" type="button" onClick={() => deleteMilestone(milestone._id, milestone.title)} aria-label={`Delete ${milestone.title}`}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : <p className="portal-empty">The delivery plan is being prepared. Milestones will appear here when the team adds them.</p>}

              {!isClient && (
                <form className="milestone-create-form" onSubmit={addMilestone}>
                  <h3>Add a milestone</h3>
                  <div className="milestone-form-grid">
                    <label className="form-field"><span>Milestone name</span><input value={milestoneForm.title} onChange={(event) => setMilestoneForm((current) => ({ ...current, title: event.target.value }))} required minLength={2} maxLength={120} placeholder="e.g. Initial design review" /></label>
                    <label className="form-field"><span>Target date</span><input type="date" value={milestoneForm.dueDate} onChange={(event) => setMilestoneForm((current) => ({ ...current, dueDate: event.target.value }))} /></label>
                    <label className="form-field milestone-description-field"><span>Details</span><input value={milestoneForm.description} onChange={(event) => setMilestoneForm((current) => ({ ...current, description: event.target.value }))} maxLength={500} placeholder="Optional milestone details" /></label>
                  </div>
                  <button className="button button-primary" type="submit" disabled={submitting}><Plus size={15} /> Add milestone</button>
                </form>
              )}
            </section>

            <aside className="portal-panel project-manage-panel">
              <div className="portal-panel-heading"><div><span className="section-kicker"><span>Workspace details</span></span><h2>Project status</h2></div><ShieldCheck size={19} /></div>
              <div className="project-info-row"><span>Service</span><strong>{project.service}</strong></div>
              <div className="project-info-row"><span>Client</span><strong>{project.client?.name || 'Client account'}</strong></div>
              <div className="project-info-row"><span>Project lead</span><strong>{project.assignedAdmin?.name || 'Duo Studio Admin'}</strong></div>
              {!isClient && (
                <div className="project-controls">
                  <label className="form-field">
                    <span>Update status</span>
                    <select value={project.status} onChange={(event) => updateProject({ status: event.target.value })}>
                      {projectStatuses.map((status) => <option value={status} key={status}>{readableStatus(status)}</option>)}
                    </select>
                  </label>
                </div>
              )}
              <div className="project-brief">
                <div className="project-brief-head">
                  <span>Original brief</span>
                  {!isClient && (
                    <button className="icon-button" type="button" onClick={() => setEditingDetails((open) => !open)} aria-label="Edit project title and brief">
                      {editingDetails ? <X size={13} /> : <Pencil size={13} />}
                    </button>
                  )}
                </div>
                {editingDetails ? (
                  <form
                    className="stacked-form brief-edit-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      updateProject({ title: detailsForm.title, summary: detailsForm.summary })
                    }}
                  >
                    <label className="form-field"><span>Title</span><input value={detailsForm.title} onChange={(e) => setDetailsForm((c) => ({ ...c, title: e.target.value }))} required minLength={2} maxLength={160} /></label>
                    <label className="form-field"><span>Summary</span><textarea rows="4" value={detailsForm.summary} onChange={(e) => setDetailsForm((c) => ({ ...c, summary: e.target.value }))} required minLength={5} maxLength={2000} /></label>
                    <button className="button button-primary button-compact" type="submit">Save brief</button>
                  </form>
                ) : (
                  <p>{project.summary}</p>
                )}
              </div>
            </aside>
          </div>

          <div className="workspace-stack">
            <InvoicesPanel
              invoices={invoices}
              fixedProjectId={projectId}
              isClient={isClient}
              onReload={loadProject}
              onError={setError}
              onNotice={setNotice}
            />
          </div>

          {project.status === 'completed' && (isClient || existingReview) && (
            <section className="portal-panel workspace-stack">
              <div className="portal-panel-heading">
                <div><span className="section-kicker"><span>Client feedback</span></span><h2>Project review</h2></div>
                <Star size={19} />
              </div>
              {existingReview ? (
                <div className="review-admin-card">
                  <div>
                    <div className="request-title-row">
                      <h3>{existingReview.title}</h3>
                      <span className={`review-status review-status-${existingReview.status}`}>{existingReview.status}</span>
                    </div>
                    <div className="review-stars">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} size={14} fill={n <= existingReview.rating ? '#f59e0b' : 'none'} color={n <= existingReview.rating ? '#f59e0b' : '#cbd5e1'} />
                      ))}
                    </div>
                    <p>{existingReview.comment}</p>
                  </div>
                </div>
              ) : (
                <form className="stacked-form" onSubmit={submitReview}>
                  <div className="star-picker" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="star-pick-btn"
                        aria-label={`${n} stars`}
                        onClick={() => setReviewForm((c) => ({ ...c, rating: n }))}
                      >
                        <Star size={22} fill={n <= reviewForm.rating ? '#f59e0b' : 'none'} color={n <= reviewForm.rating ? '#f59e0b' : '#cbd5e1'} />
                      </button>
                    ))}
                    <span>{reviewForm.rating} / 5</span>
                  </div>
                  <label className="form-field"><span>Headline</span><input value={reviewForm.title} onChange={(e) => setReviewForm((c) => ({ ...c, title: e.target.value }))} required minLength={3} maxLength={120} placeholder="Summarize your experience" /></label>
                  <label className="form-field"><span>Your review</span><textarea rows="3" value={reviewForm.comment} onChange={(e) => setReviewForm((c) => ({ ...c, comment: e.target.value }))} required minLength={10} maxLength={1200} placeholder="How did Duo Studio help your project?" /></label>
                  <button className="button button-primary button-compact" type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit review'}</button>
                </form>
              )}
            </section>
          )}

          <section className="portal-panel project-updates-panel">
            <div className="portal-panel-heading"><div><span className="section-kicker"><span>Project conversation</span></span><h2>Updates &amp; messages</h2></div><Send size={18} /></div>
            <div className="project-update-list">
              {updates.length ? updates.map((update) => {
                const canDelete = update.author === (user.id || user._id) || !isClient
                return (
                  <article className={`project-update${update.authorRole === 'client' ? ' project-update-client' : ''}${update.visibility === 'team' ? ' project-update-private' : ''}`} key={update._id}>
                    <div className="project-update-heading">
                      <strong>{update.authorName}</strong>
                      <span>{update.authorRole}</span>
                      {update.visibility === 'team' && <em>Private note</em>}
                      <time>{shortDate(update.createdAt)}</time>
                      {canDelete && (
                        <button className="icon-button icon-button-danger" type="button" onClick={() => deleteUpdate(update._id)} aria-label="Delete update">
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                    <p>{update.message}</p>
                  </article>
                )
              }) : <p className="portal-empty">No updates yet. Start the conversation with the Duo Studio team.</p>}
            </div>
            <form className="project-update-form" onSubmit={postUpdate}>
              <label className="form-field">
                <span>{visibility === 'team' ? 'Private admin note' : 'Share an update'}</span>
                <textarea value={message} onChange={(event) => { setMessage(event.target.value); setError('') }} required maxLength={1000} rows="3" placeholder={isClient ? 'Ask a question or share a project update…' : 'Write a clear update for the project…'} />
              </label>
              <div className="project-update-actions">
                {!isClient && <label className="project-visibility"><input type="checkbox" checked={visibility === 'team'} onChange={(event) => setVisibility(event.target.checked ? 'team' : 'client')} /> Private note (hidden from client)</label>}
                <button className="button button-primary" type="submit" disabled={submitting || !message.trim()}>{submitting ? 'Posting…' : 'Post update'} <ArrowRight size={15} /></button>
              </div>
              {!isClient && <small className="project-visibility-note">Private notes are only visible to the admin.</small>}
            </form>
          </section>

          <p className="portal-help"><Link to="/portal"><ArrowLeft size={14} /> Back to all projects and requests</Link></p>
        </div>
      </section>
    </>
  )
}
