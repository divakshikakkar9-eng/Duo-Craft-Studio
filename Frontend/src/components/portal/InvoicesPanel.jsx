import { useState } from 'react'
import { Check, MessageCircle, Plus, Receipt, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatMoney } from '../../hooks/useServices.js'
import { apiRequest } from '../../lib/api.js'

const upiId = (import.meta.env.VITE_UPI_ID || '').trim()
const upiPayeeName = (import.meta.env.VITE_UPI_PAYEE_NAME || 'DigitalX').trim()
const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')
const emptyItem = { description: '', quantity: 1, unitPrice: '' }
const allowedTransitions = {
  draft: ['draft', 'sent', 'cancelled'],
  sent: ['sent', 'draft', 'approved', 'paid', 'cancelled'],
  approved: ['approved', 'paid', 'cancelled'],
  paid: ['paid'],
  cancelled: ['cancelled', 'draft'],
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'No due date'
}

export default function InvoicesPanel({
  invoices,
  projects = [],
  fixedProjectId = null,
  isClient,
  onReload,
  onError,
  onNotice,
}) {
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    projectId: fixedProjectId || '',
    title: '',
    currency: 'INR',
    taxRate: 0,
    dueDate: '',
    notes: '',
    sendImmediately: true,
    lineItems: [{ ...emptyItem }],
  })

  function updateItem(index, field, value) {
    setForm((current) => ({
      ...current,
      lineItems: current.lineItems.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }))
  }

  function addItem() {
    setForm((current) => ({ ...current, lineItems: [...current.lineItems, { ...emptyItem }] }))
  }

  function removeItem(index) {
    setForm((current) => ({
      ...current,
      lineItems: current.lineItems.filter((_, i) => i !== index),
    }))
  }

  async function createInvoice(event) {
    event.preventDefault()
    setSaving(true)
    onError('')
    onNotice('')
    try {
      await apiRequest('/api/portal/invoices', {
        method: 'POST',
        body: JSON.stringify({
          projectId: fixedProjectId || form.projectId,
          title: form.title,
          currency: form.currency,
          taxRate: Number(form.taxRate) || 0,
          dueDate: form.dueDate || undefined,
          notes: form.notes,
          sendImmediately: form.sendImmediately,
          lineItems: form.lineItems.map((item) => ({
            description: item.description,
            quantity: Number(item.quantity),
            unitPrice: Number(item.unitPrice),
          })),
        }),
      })
      setShowForm(false)
      setForm({
        projectId: fixedProjectId || '',
        title: '',
        currency: 'INR',
        taxRate: 0,
        dueDate: '',
        notes: '',
        sendImmediately: true,
        lineItems: [{ ...emptyItem }],
      })
      onNotice('Quote / invoice created.')
      await onReload()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not create invoice.')
    } finally {
      setSaving(false)
    }
  }

  async function updateInvoiceStatus(invoiceId, status) {
    onError('')
    onNotice('')
    try {
      await apiRequest(`/api/portal/invoices/${invoiceId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      onNotice(`Invoice marked ${status}.`)
      await onReload()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update invoice status.')
    }
  }

  async function deleteInvoice(invoiceId) {
    if (!window.confirm('Delete this invoice?')) return
    onError('')
    onNotice('')
    try {
      await apiRequest(`/api/portal/invoices/${invoiceId}`, { method: 'DELETE' })
      onNotice('Invoice deleted.')
      await onReload()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not delete invoice.')
    }
  }

  const estimatedSubtotal = form.lineItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0,
  )
  const estimatedTotal = estimatedSubtotal * (1 + (Number(form.taxRate) || 0) / 100)

  return (
    <section className="portal-panel">
      <div className="portal-panel-heading">
        <div>
          <span className="section-kicker"><span>Billing &amp; quotes</span></span>
          <h2>{fixedProjectId ? 'Quotes & invoices' : 'All quotes & invoices'}</h2>
        </div>
        <div className="panel-heading-actions">
          {!isClient && (fixedProjectId || projects.length > 0) && (
            <button className="button button-primary button-compact" type="button" onClick={() => setShowForm((open) => !open)}>
              <Plus size={14} /> New quote
            </button>
          )}
          <Receipt size={19} />
        </div>
      </div>

      {showForm && !isClient && (
        <form className="subpanel-form" onSubmit={createInvoice}>
          <div className="subpanel-form-head">
            <h3>Create project quote / invoice</h3>
            <button className="icon-button" type="button" onClick={() => setShowForm(false)} aria-label="Close invoice form"><X size={16} /></button>
          </div>
          <div className="subpanel-form-grid">
            {!fixedProjectId && (
              <label className="form-field form-field-wide">
                <span>Project *</span>
                <select value={form.projectId} onChange={(e) => setForm((c) => ({ ...c, projectId: e.target.value }))} required>
                  <option value="">Choose a project</option>
                  {projects.map((p) => <option key={p._id} value={p._id}>{p.title} ({p.client?.name || 'Client'})</option>)}
                </select>
              </label>
            )}
            <label className="form-field"><span>Title *</span><input value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} required minLength={2} maxLength={160} placeholder="e.g. Phase 1 Website Build" /></label>
            <label className="form-field"><span>Due date</span><input type="date" value={form.dueDate} onChange={(e) => setForm((c) => ({ ...c, dueDate: e.target.value }))} /></label>
            <label className="form-field"><span>Currency</span><input value={form.currency} onChange={(e) => setForm((c) => ({ ...c, currency: e.target.value.toUpperCase() }))} maxLength={3} /></label>
            <label className="form-field"><span>Tax rate (%)</span><input type="number" min="0" max="50" step="0.1" value={form.taxRate} onChange={(e) => setForm((c) => ({ ...c, taxRate: e.target.value }))} /></label>
          </div>

          <div className="invoice-items-editor">
            <div className="invoice-items-head">
              <span>Line items</span>
              <button className="text-link" type="button" onClick={addItem}><Plus size={13} /> Add row</button>
            </div>
            {form.lineItems.map((item, idx) => (
              <div className="invoice-item-row" key={idx}>
                <input value={item.description} onChange={(e) => updateItem(idx, 'description', e.target.value)} required placeholder="Deliverable description" />
                <input type="number" min="1" step="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} required aria-label="Quantity" />
                <input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(idx, 'unitPrice', e.target.value)} required placeholder="Unit price" aria-label="Unit price" />
                {form.lineItems.length > 1 && (
                  <button className="icon-button icon-button-danger" type="button" onClick={() => removeItem(idx)} aria-label="Remove item"><Trash2 size={13} /></button>
                )}
              </div>
            ))}
            <div className="invoice-estimate">Estimated total: <strong>{formatMoney(estimatedTotal, form.currency)}</strong></div>
          </div>

          <label className="form-field">
            <span>Notes (optional)</span>
            <textarea rows="2" value={form.notes} onChange={(e) => setForm((c) => ({ ...c, notes: e.target.value }))} maxLength={1000} placeholder="Payment terms, scope notes, or instructions" />
          </label>
          <label className="project-visibility">
            <input type="checkbox" checked={form.sendImmediately} onChange={(e) => setForm((c) => ({ ...c, sendImmediately: e.target.checked }))} /> Send directly to client (otherwise save as draft)
          </label>
          <div className="subpanel-form-actions">
            <button className="button button-primary button-compact" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create quote'}</button>
            <button className="button button-outline button-compact" type="button" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {invoices.length ? (
        <div className="invoice-list">
          {invoices.map((invoice) => (
            <article className="invoice-card" key={invoice._id}>
              <div className="invoice-card-main">
                <div className="request-title-row">
                  <h3>{invoice.title}</h3>
                  <span className={`invoice-status invoice-status-${invoice.status}`}>{invoice.status}</span>
                </div>
                <div className="request-meta">
                  <strong>{invoice.invoiceNumber}</strong>
                  {!fixedProjectId && invoice.project && (
                    <Link className="inline-project-link" to={`/portal/projects/${invoice.project._id}`}>{invoice.project.title}</Link>
                  )}
                  {!isClient && <span>{invoice.client?.name || 'Client'}</span>}
                  <span>Due: {formatDate(invoice.dueDate)}</span>
                </div>
                <ul className="invoice-mini-items">
                  {invoice.lineItems.map((item, idx) => (
                    <li key={item._id || idx}>
                      <span>{item.description} × {item.quantity}</span>
                      <strong>{formatMoney(item.quantity * item.unitPrice, invoice.currency)}</strong>
                    </li>
                  ))}
                </ul>
                {invoice.notes && <p className="invoice-notes">{invoice.notes}</p>}
              </div>

              <div className="invoice-card-side">
                <div className="invoice-total-box">
                  <small>Total</small>
                  <strong>{formatMoney(invoice.total, invoice.currency)}</strong>
                  {invoice.taxRate > 0 && <span>incl. {invoice.taxRate}% tax</span>}
                </div>
                {isClient && invoice.status === 'sent' && (
                  <button className="button button-primary button-compact" type="button" onClick={() => updateInvoiceStatus(invoice._id, 'approved')}>
                    <Check size={14} /> Approve quote
                  </button>
                )}
                {isClient && invoice.status === 'approved' && invoice.currency === 'INR' && (
                  <div className="invoice-payment-actions">
                    {upiId ? (
                      <a
                        className="button button-primary button-compact"
                        href={`upi://pay?${new URLSearchParams({
                          pa: upiId,
                          pn: upiPayeeName,
                          am: Number(invoice.total).toFixed(2),
                          cu: 'INR',
                          tn: `Invoice ${invoice.invoiceNumber}`,
                        }).toString()}`}
                      >
                        Pay with UPI
                      </a>
                    ) : (
                      <p>UPI payment details will be added after the order is confirmed.</p>
                    )}
                    {whatsappNumber && (
                      <a
                        className="text-link"
                        href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`I have paid invoice ${invoice.invoiceNumber}. My UPI transaction reference is: `)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle size={14} /> Send payment reference
                      </a>
                    )}
                    <small>UPI payments are checked manually. The team will mark this invoice paid after confirming the payment.</small>
                  </div>
                )}
                {!isClient && (
                  <div className="invoice-admin-controls">
                    <select aria-label={`Status for ${invoice.invoiceNumber}`} value={invoice.status} onChange={(e) => updateInvoiceStatus(invoice._id, e.target.value)}>
                      {(allowedTransitions[invoice.status] || [invoice.status]).map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                    <button className="icon-button icon-button-danger" type="button" onClick={() => deleteInvoice(invoice._id)} aria-label={`Delete ${invoice.invoiceNumber}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="portal-empty">{isClient ? 'No quotes or invoices have been sent to your account yet.' : 'No invoices created yet.'}</p>
      )}
    </section>
  )
}
