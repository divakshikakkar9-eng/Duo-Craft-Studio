import { BarChart3, CheckCircle2, ClipboardList, FolderKanban, Star, Wallet } from 'lucide-react'
import { formatCurrencyTotals, formatMoney } from '../../hooks/useServices.js'

const statusColors = {
  new: '#416cff',
  reviewing: '#f59e0b',
  planning: '#6366f1',
  'in-progress': '#0891b2',
  'on-hold': '#d97706',
  completed: '#16a34a',
  declined: '#ef4444',
  cancelled: '#94a3b8',
}

function BarBreakdown({ title, items }) {
  const max = Math.max(1, ...items.map((item) => item.count))
  return (
    <div className="analytics-card">
      <h3>{title}</h3>
      {items.length ? (
        <div className="bar-list">
          {items.map((item) => (
            <div className="bar-row" key={item._id}>
              <div className="bar-meta">
                <span>{String(item._id).replace('-', ' ')}</span>
                <strong>{item.count}</strong>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${Math.round((item.count / max) * 100)}%`,
                    background: statusColors[item._id] || '#416cff',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="portal-empty">No data recorded yet.</p>
      )}
    </div>
  )
}

export default function AnalyticsPanel({ analytics, loading }) {
  if (loading) return <p className="portal-empty">Loading analytics…</p>
  if (!analytics) return <p className="portal-empty">Analytics are unavailable right now.</p>

  const maxMonthly = Math.max(1, ...(analytics.monthlyRequests || []).map((m) => m.count))
  const byCurrency = analytics.invoiceSummaryByCurrency || []
  const sumByCurrency = (statuses) => {
    const totals = new Map()
    let count = 0
    for (const row of byCurrency) {
      if (!statuses.includes(row.status)) continue
      const currency = row.currency || 'USD'
      totals.set(currency, Math.round(((totals.get(currency) || 0) + (row.amount || 0)) * 100) / 100)
      count += row.count || 0
    }
    return {
      count,
      entries: Array.from(totals.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([currency, amount]) => ({ currency, amount })),
    }
  }
  const paidSummary = byCurrency.length
    ? sumByCurrency(['paid'])
    : {
        count: (analytics.invoiceSummary || []).find((row) => row._id === 'paid')?.count || 0,
        entries: [],
      }
  const paidInvoice = (analytics.invoiceSummary || []).find((row) => row._id === 'paid')
  const pendingSummary = byCurrency.length
    ? sumByCurrency(['sent', 'approved'])
    : {
        count: 0,
        entries: [],
      }
  const pendingTotal = (analytics.invoiceSummary || [])
    .filter((row) => ['sent', 'approved'].includes(row._id))
    .reduce((sum, row) => sum + (row.amount || 0), 0)

  return (
    <section className="portal-panel">
      <div className="portal-panel-heading">
        <div>
          <span className="section-kicker"><span>MongoDB aggregations</span></span>
          <h2>Business analytics</h2>
        </div>
        <BarChart3 size={20} />
      </div>

      <div className="analytics-kpi-grid">
        <article className="analytics-kpi">
          <Wallet size={17} />
          <small>Collected revenue</small>
          <strong>{paidSummary.entries.length ? formatCurrencyTotals(paidSummary.entries) : formatMoney(paidInvoice?.amount || 0, 'USD')}</strong>
          <span>{paidSummary.count} paid invoice{paidSummary.count === 1 ? '' : 's'}</span>
        </article>
        <article className="analytics-kpi">
          <ClipboardList size={17} />
          <small>Open receivables</small>
          <strong>{pendingSummary.entries.length ? formatCurrencyTotals(pendingSummary.entries) : formatMoney(pendingTotal, 'USD')}</strong>
          <span>Sent &amp; approved quotes</span>
        </article>
        <article className="analytics-kpi">
          <FolderKanban size={17} />
          <small>Active services</small>
          <strong>{analytics.activeServicesCount ?? 0}</strong>
          <span>Published in catalog</span>
        </article>
        <article className="analytics-kpi">
          <Star size={17} />
          <small>Client rating</small>
          <strong>{analytics.averageRating ? `${analytics.averageRating} / 5` : '—'}</strong>
          <span>{analytics.approvedReviewsCount || 0} approved review{analytics.approvedReviewsCount === 1 ? '' : 's'}</span>
        </article>
      </div>

      <div className="analytics-card analytics-chart-card">
        <h3>Enquiries over the last 6 months</h3>
        <div className="column-chart" role="img" aria-label="Monthly enquiry bar chart">
          {(analytics.monthlyRequests || []).map((month) => (
            <div className="column-item" key={`${month.year}-${month.label}`}>
              <span className="column-value">{month.count}</span>
              <div className="column-track">
                <div
                  className="column-bar"
                  style={{ height: `${month.count ? Math.max(8, Math.round((month.count / maxMonthly) * 100)) : 2}%` }}
                />
              </div>
              <small>{month.label}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="analytics-grid-two">
        <BarBreakdown title="Requests by status" items={analytics.requestsByStatus || []} />
        <BarBreakdown title="Projects by status" items={analytics.projectsByStatus || []} />
      </div>

      <div className="analytics-card">
        <div className="analytics-card-title">
          <h3>Most requested services</h3>
          <CheckCircle2 size={16} />
        </div>
        {(analytics.topServices || []).length ? (
          <div className="bar-list">
            {analytics.topServices.map((service) => {
              const max = Math.max(1, ...analytics.topServices.map((s) => s.count))
              return (
                <div className="bar-row" key={service._id}>
                  <div className="bar-meta">
                    <span>{service._id}</span>
                    <strong>{service.count}</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.round((service.count / max) * 100)}%`, background: '#416cff' }} />
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="portal-empty">Service demand metrics will appear as enquiries come in.</p>
        )}
      </div>
    </section>
  )
}
