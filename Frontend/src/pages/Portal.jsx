import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Download,
  Layers,
  LogOut,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserCog,
  Users,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import AnalyticsPanel from '../components/portal/AnalyticsPanel.jsx'
import InvoicesPanel from '../components/portal/InvoicesPanel.jsx'
import NotificationsPanel from '../components/portal/NotificationsPanel.jsx'
import ReviewsPanel from '../components/portal/ReviewsPanel.jsx'
import ServicesManagerPanel from '../components/portal/ServicesManagerPanel.jsx'
import useAuth from '../context/useAuth.js'
import { formatCurrencyTotals, formatMoney, useServices } from '../hooks/useServices.js'
import { apiRequest } from '../lib/api.js'
import { downloadCsv } from '../lib/csv.js'

const requestStatuses = ['new', 'reviewing', 'in-progress', 'completed', 'declined']
const projectStatuses = ['planning', 'in-progress', 'on-hold', 'completed', 'cancelled']
const emptyStats = {
  total: 0,
  new: 0,
  inProgress: 0,
  completed: 0,
  clients: 0,
  projects: 0,
  activeProjects: 0,
  unreadNotifications: 0,
  pendingReviews: 0,
  totalPaid: 0,
}

function readableStatus(status) {
  return String(status || '').replace('-', ' ')
}

function formatDate(date) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(date))
}

export default function Portal() {
  const { user, signOut, unreadCount, setUnreadCount } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'overview'

  const isClient = user.role === 'client'

  const { services } = useServices()
  const [requests, setRequests] = useState([])
  const [projects, setProjects] = useState([])
  const [invoices, setInvoices] = useState([])
  const [reviews, setReviews] = useState([])
  const [notifications, setNotifications] = useState([])
  const [managedServices, setManagedServices] = useState([])
  const [clients, setClients] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [stats, setStats] = useState(emptyStats)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [requestSearch, setRequestSearch] = useState('')
  const [requestStatusFilter, setRequestStatusFilter] = useState('all')
  const [projectSearch, setProjectSearch] = useState('')
  const [projectStatusFilter, setProjectStatusFilter] = useState('all')

  const [requestForm, setRequestForm] = useState({ service: '', message: '' })
  const [submitting, setSubmitting] = useState(false)

  const setTab = (tab) => {
    setSearchParams(tab === 'overview' ? {} : { tab })
    setError('')
    setNotice('')
  }

  const loadPortal = useCallback(async () => {
    try {
      const baseRequests = [
        apiRequest('/api/portal/requests'),
        apiRequest('/api/portal/stats'),
        apiRequest('/api/portal/projects'),
        apiRequest('/api/portal/invoices'),
        apiRequest('/api/portal/reviews'),
        apiRequest('/api/portal/notifications'),
      ]

      if (!isClient) {
        baseRequests.push(
          apiRequest('/api/portal/analytics'),
          apiRequest('/api/portal/clients'),
          apiRequest('/api/services?includeInactive=true'),
        )
      }

      const results = await Promise.all(baseRequests)
      setError('')
      setRequests(results[0].requests || [])
      setStats(results[1].stats || emptyStats)
      setProjects(results[2].projects || [])
      setInvoices(results[3].invoices || [])
      setReviews(results[4].reviews || [])
      setNotifications(results[5].notifications || [])
      setUnreadCount(results[5].unreadCount || 0)

      if (!isClient) {
        setAnalytics(results[6].analytics || null)
        setClients(results[7].clients || [])
        setManagedServices(results[8].services || [])
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'We could not load your workspace.')
    } finally {
      setLoading(false)
    }
  }, [isClient, setUnreadCount])

  // Loading this route requires synchronizing the visible workspace with the API.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    loadPortal()
  }, [loadPortal])

  const filteredRequests = useMemo(() => {
    const q = requestSearch.trim().toLowerCase()
    return requests.filter((req) => {
      if (requestStatusFilter !== 'all' && req.status !== requestStatusFilter) return false
      if (!q) return true
      return (
        (req.service || '').toLowerCase().includes(q) ||
        (req.name || '').toLowerCase().includes(q) ||
        (req.email || '').toLowerCase().includes(q) ||
        (req.message || '').toLowerCase().includes(q)
      )
    })
  }, [requests, requestSearch, requestStatusFilter])

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase()
    return projects.filter((proj) => {
      if (projectStatusFilter !== 'all' && proj.status !== projectStatusFilter) return false
      if (!q) return true
      return (
        (proj.title || '').toLowerCase().includes(q) ||
        (proj.service || '').toLowerCase().includes(q) ||
        (proj.client?.name || '').toLowerCase().includes(q)
      )
    })
  }, [projects, projectSearch, projectStatusFilter])

  async function submitRequest(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      await apiRequest('/api/portal/requests', {
        method: 'POST',
        body: JSON.stringify(requestForm),
      })
      setRequestForm({ service: '', message: '' })
      setNotice('Your project request is in. You can follow its progress below.')
      await loadPortal()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Your request could not be sent.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateStatus(requestId, status) {
    setError('')
    try {
      await apiRequest(`/api/portal/requests/${requestId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      await loadPortal()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The request status could not be changed.')
    }
  }

  async function deleteRequest(requestId) {
    if (!window.confirm(isClient ? 'Withdraw this request?' : 'Delete this request permanently?')) return
    setError('')
    setNotice('')
    try {
      await apiRequest(`/api/portal/requests/${requestId}`, { method: 'DELETE' })
      setNotice(isClient ? 'Request withdrawn.' : 'Request deleted.')
      await loadPortal()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete request.')
    }
  }

  async function startProject(requestId) {
    setError('')
    setNotice('')
    try {
      await apiRequest('/api/portal/projects', {
        method: 'POST',
        body: JSON.stringify({ requestId }),
      })
      setNotice('Project workspace created. Open it to plan milestones and quotes.')
      await loadPortal()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The project workspace could not be created.')
    }
  }

  function exportRequestsCsv() {
    downloadCsv(
      'duo-studio-requests.csv',
      [
        { label: 'Service', get: (r) => r.service || 'General enquiry' },
        { label: 'Client Name', get: (r) => r.name },
        { label: 'Email', get: (r) => r.email },
        { label: 'Phone', get: (r) => r.phone || '' },
        { label: 'Status', get: (r) => r.status },
        { label: 'Message', get: (r) => r.message },
        { label: 'Created', get: (r) => r.createdAt },
      ],
      filteredRequests,
    )
  }

  function exportProjectsCsv() {
    downloadCsv(
      'duo-studio-projects.csv',
      [
        { label: 'Title', get: (p) => p.title },
        { label: 'Service', get: (p) => p.service },
        { label: 'Status', get: (p) => p.status },
        { label: 'Client', get: (p) => p.client?.name || '' },
        { label: 'Milestones', get: (p) => p.milestones.length },
        { label: 'Completed Milestones', get: (p) => p.milestones.filter((m) => m.status === 'completed').length },
        { label: 'Updated', get: (p) => p.updatedAt },
      ],
      filteredProjects,
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BriefcaseBusiness },
    { id: 'projects', label: `Projects (${projects.length})`, icon: BriefcaseBusiness },
    { id: 'requests', label: `Requests (${requests.length})`, icon: ClipboardList },
    { id: 'invoices', label: `Invoices (${invoices.length})`, icon: Receipt },
    { id: 'reviews', label: `Reviews${!isClient && stats.pendingReviews ? ` (${stats.pendingReviews})` : ''}`, icon: Star },
    ...(!isClient
      ? [
          { id: 'services', label: 'Services', icon: Layers },
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
          { id: 'clients', label: `Clients (${clients.length})`, icon: Users },
        ]
      : []),
    { id: 'notifications', label: `Alerts${unreadCount ? ` (${unreadCount})` : ''}`, icon: Bell },
  ]

  const renderProjectsPanel = () => (
    <section className="portal-panel">
      <div className="portal-panel-heading">
        <div>
          <span className="section-kicker"><span>Delivery workspace</span></span>
          <h2>{isClient ? 'Your projects' : 'Managed projects'}</h2>
        </div>
        <div className="panel-heading-actions">
          {!isClient && filteredProjects.length > 0 && (
            <button className="button button-outline button-compact" type="button" onClick={exportProjectsCsv}>
              <Download size={13} /> Export CSV
            </button>
          )}
          <BriefcaseBusiness size={20} />
        </div>
      </div>

      <div className="portal-filter-bar">
        <label className="search-input-wrap search-compact">
          <Search size={14} />
          <input value={projectSearch} onChange={(e) => setProjectSearch(e.target.value)} placeholder="Search projects…" aria-label="Search projects" />
        </label>
        <select value={projectStatusFilter} onChange={(e) => setProjectStatusFilter(e.target.value)} aria-label="Filter projects by status">
          <option value="all">All statuses</option>
          {projectStatuses.map((s) => <option key={s} value={s}>{readableStatus(s)}</option>)}
        </select>
      </div>

      {loading ? <p className="portal-empty">Loading projects…</p> : filteredProjects.length ? (
        <div className="project-summary-list">
          {filteredProjects.map((project) => {
            const done = project.milestones.filter((m) => m.status === 'completed').length
            const pct = project.milestones.length ? Math.round((done / project.milestones.length) * 100) : 0
            return (
              <article className="project-summary-card" key={project._id}>
                <div className="project-summary-main">
                  <div className="request-title-row">
                    <h3>{project.title}</h3>
                    <span className={`project-status project-status-${project.status}`}>{readableStatus(project.status)}</span>
                  </div>
                  <p>{project.service} · {done}/{project.milestones.length} milestone{project.milestones.length === 1 ? '' : 's'} complete</p>
                  {project.milestones.length > 0 && (
                    <div className="mini-progress-track" aria-label={`${pct}% milestones completed`}>
                      <div className="mini-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  <div className="request-meta">
                    {!isClient && <span>Client: {project.client?.name || 'Client account'}</span>}
                    <span>Updated {formatDate(project.updatedAt)}</span>
                  </div>
                </div>
                <Link className="text-link" to={`/portal/projects/${project._id}`}>Open project <ArrowRight size={15} /></Link>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="portal-empty">
          {projects.length
            ? 'No projects match your current filter.'
            : isClient
              ? 'Your approved project workspaces will appear here.'
              : 'No projects yet. Convert a client request to start tracking delivery.'}
        </p>
      )}
    </section>
  )

  const renderRequestsPanel = () => (
    <section className="portal-panel">
      <div className="portal-panel-heading">
        <div>
          <span className="section-kicker"><span>{isClient ? 'Your activity' : 'Client work'}</span></span>
          <h2>{isClient ? 'Project requests' : 'Recent requests'}</h2>
        </div>
        <div className="panel-heading-actions">
          {!isClient && filteredRequests.length > 0 && (
            <button className="button button-outline button-compact" type="button" onClick={exportRequestsCsv}>
              <Download size={13} /> Export CSV
            </button>
          )}
          <ClipboardList size={20} />
        </div>
      </div>

      <div className="portal-filter-bar">
        <label className="search-input-wrap search-compact">
          <Search size={14} />
          <input value={requestSearch} onChange={(e) => setRequestSearch(e.target.value)} placeholder="Search requests…" aria-label="Search requests" />
        </label>
        <select value={requestStatusFilter} onChange={(e) => setRequestStatusFilter(e.target.value)} aria-label="Filter requests by status">
          <option value="all">All statuses</option>
          {requestStatuses.map((s) => <option key={s} value={s}>{readableStatus(s)}</option>)}
        </select>
      </div>

      {loading ? <p className="portal-empty">Loading your workspace…</p> : filteredRequests.length ? (
        <div className="request-list">
          {filteredRequests.map((request) => {
            const project = projects.find((item) => item.request?.toString() === request._id || item.request?._id === request._id)
            const canDelete = !project && (!isClient || request.status === 'new')
            return (
              <article className="request-card" key={request._id}>
                <div className="request-main">
                  <div className="request-title-row">
                    <h3>{request.service || 'General enquiry'}</h3>
                    <span className={`request-status status-${request.status}`}>{readableStatus(request.status)}</span>
                  </div>
                  <p>{request.message}</p>
                  <div className="request-meta">
                    <span>{request.name}</span>
                    <span>{request.email}</span>
                    {request.phone && <span>{request.phone}</span>}
                    <span>{formatDate(request.createdAt)}</span>
                  </div>
                </div>
                {isClient && (
                  <div className="request-actions">
                    {project && <Link className="button button-outline request-project-link" to={`/portal/projects/${project._id}`}>Open project <ArrowRight size={15} /></Link>}
                    {canDelete && (
                      <button className="icon-button icon-button-danger" type="button" onClick={() => deleteRequest(request._id)} aria-label="Withdraw request">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                )}
                {!isClient && (
                  <div className="request-actions">
                    <label className="request-status-control">
                      <span>Update status</span>
                      <select aria-label={`Update status for ${request.service || 'request'}`} value={request.status} onChange={(event) => updateStatus(request._id, event.target.value)}>
                        {requestStatuses.map((status) => <option value={status} key={status}>{readableStatus(status)}</option>)}
                      </select>
                    </label>
                    <div className="row-actions">
                      {project ? (
                        <Link className="button button-outline request-project-link" to={`/portal/projects/${project._id}`}>Open project <ArrowRight size={15} /></Link>
                      ) : request.client && !['completed', 'declined'].includes(request.status) ? (
                        <button className="button button-primary request-project-link" type="button" onClick={() => startProject(request._id)}>Start project <Plus size={15} /></button>
                      ) : <small className="request-convert-note">Unlinked enquiry</small>}
                      {canDelete && (
                        <button className="icon-button icon-button-danger" type="button" onClick={() => deleteRequest(request._id)} aria-label="Delete request">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <p className="portal-empty">
          {requests.length ? 'No requests match your current filter.' : isClient ? 'No project requests yet.' : 'No requests have come in yet.'}
        </p>
      )}
    </section>
  )

  return (
    <>
      <section className="portal-hero">
        <div className="container portal-hero-inner">
          <div>
            <span className="eyebrow eyebrow-light"><span className="status-dot" /> Secure workspace · {user.role}</span>
            <h1>Good to see you,<br /><span>{user.name.split(' ')[0]}.</span></h1>
            <p>{isClient ? 'Submit project requests, track milestones, approve quotes, and share reviews in one place.' : 'Manage enquiries, delivery workspaces, services, quotes, reviews, and live analytics.'}</p>
          </div>
          <div className="portal-hero-actions">
            <Link className="button button-ghost portal-signout" to="/portal/profile"><UserCog size={16} /> Profile</Link>
            <button className="button button-ghost portal-signout" onClick={signOut} type="button"><LogOut size={16} /> Sign out</button>
          </div>
        </div>
      </section>

      <section className="portal-content">
        <div className="container">
          <div className="portal-welcome">
            <div><span className="section-kicker"><span>MERN Workspace</span></span><h2>{user.company ? user.company : isClient ? 'Client portal' : 'Admin dashboard'}</h2></div>
            <span className="portal-role"><ShieldCheck size={15} /> {isClient ? 'Client account' : 'Administrator'}</span>
          </div>

          <nav className="portal-tabs" aria-label="Workspace sections">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`portal-tab${activeTab === id ? ' is-active' : ''}`}
                onClick={() => setTab(id)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </nav>

          {error && <p className="form-status error" role="alert">{error}</p>}
          {notice && <p className="form-status success" role="status">{notice}</p>}

          <div className="portal-stats">
            <article className="portal-stat"><span className="portal-stat-icon"><ClipboardList size={18} /></span><small>{isClient ? 'Your requests' : 'Total requests'}</small><strong>{stats.total}</strong></article>
            <article className="portal-stat"><span className="portal-stat-icon"><BriefcaseBusiness size={18} /></span><small>Active projects</small><strong>{stats.activeProjects}</strong></article>
            <article className="portal-stat"><span className="portal-stat-icon"><Receipt size={18} /></span><small>{isClient ? 'Total paid' : 'Collected revenue'}</small><strong>{stats.paidByCurrency?.length ? formatCurrencyTotals(stats.paidByCurrency) : formatMoney(stats.totalPaid || 0, 'USD')}</strong></article>
            <article className="portal-stat"><span className="portal-stat-icon">{isClient ? <CheckCircle2 size={18} /> : <Users size={18} />}</span><small>{isClient ? 'Completed projects' : 'Client accounts'}</small><strong>{isClient ? projects.filter((project) => project.status === 'completed').length : stats.clients}</strong></article>
          </div>

          {activeTab === 'overview' && (
            <>
              {isClient && (
                <section className="portal-panel">
                  <div className="portal-panel-heading"><div><span className="section-kicker"><span>Have an idea?</span></span><h2>Start a project request</h2></div><Plus size={20} /></div>
                  <form className="portal-request-form" onSubmit={submitRequest}>
                    <label className="form-field">
                      <span>Service</span>
                      <select value={requestForm.service} onChange={(event) => setRequestForm((current) => ({ ...current, service: event.target.value }))} required>
                        <option value="">Choose a service</option>
                        {services.map((service) => <option key={service.id} value={service.title}>{service.title}</option>)}
                      </select>
                    </label>
                    <label className="form-field">
                      <span>Tell us about your project</span>
                      <textarea value={requestForm.message} onChange={(event) => setRequestForm((current) => ({ ...current, message: event.target.value }))} required minLength={10} maxLength={2000} rows="4" placeholder="What are you hoping to create or improve?" />
                    </label>
                    <button className="button button-primary" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Send request'} <ArrowRight size={16} /></button>
                  </form>
                </section>
              )}
              {renderProjectsPanel()}
              {renderRequestsPanel()}
            </>
          )}

          {activeTab === 'projects' && renderProjectsPanel()}
          {activeTab === 'requests' && renderRequestsPanel()}

          {activeTab === 'invoices' && (
            <InvoicesPanel
              invoices={invoices}
              projects={projects}
              isClient={isClient}
              onReload={loadPortal}
              onError={setError}
              onNotice={setNotice}
            />
          )}

          {activeTab === 'reviews' && (
            <ReviewsPanel
              reviews={reviews}
              isClient={isClient}
              onReload={loadPortal}
              onError={setError}
              onNotice={setNotice}
            />
          )}

          {activeTab === 'services' && !isClient && (
            <ServicesManagerPanel
              services={managedServices}
              onReload={loadPortal}
              onError={setError}
              onNotice={setNotice}
            />
          )}

          {activeTab === 'analytics' && !isClient && (
            <AnalyticsPanel analytics={analytics} loading={loading} />
          )}

          {activeTab === 'clients' && !isClient && (
            <section className="portal-panel">
              <div className="portal-panel-heading"><div><span className="section-kicker"><span>Directory</span></span><h2>Client accounts <small>{clients.length}</small></h2></div><Users size={20} /></div>
              {clients.length ? (
                <div className="clients-table-wrap">
                  <table className="clients-table">
                    <thead>
                      <tr><th>Client</th><th>Company</th><th>Requests</th><th>Projects</th><th>Joined</th></tr>
                    </thead>
                    <tbody>
                      {clients.map((client) => (
                        <tr key={client._id}>
                          <td><strong>{client.name}</strong><small>{client.email}</small></td>
                          <td>{client.company || '—'}</td>
                          <td>{client.requestCount}</td>
                          <td>{client.projectCount}</td>
                          <td>{formatDate(client.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="portal-empty">No client accounts have registered yet.</p>
              )}
            </section>
          )}

          {activeTab === 'notifications' && (
            <NotificationsPanel
              notifications={notifications}
              unreadCount={unreadCount}
              onReload={loadPortal}
              onUnreadChange={setUnreadCount}
            />
          )}

          <p className="portal-help">Need a hand? <Link to="/contact">Get in touch with Duo Studio <ArrowRight size={14} /></Link></p>
        </div>
      </section>
    </>
  )
}
