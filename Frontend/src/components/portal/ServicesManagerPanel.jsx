import { useState } from 'react'
import { Layers, Pencil, Plus, Trash2, X } from 'lucide-react'
import { formatMoney } from '../../hooks/useServices.js'
import { apiRequest } from '../../lib/api.js'
import { serviceIconNames } from '../../lib/serviceIcons.js'

const categories = ['Development', 'Design', 'Growth', 'Support', 'Operations', 'Strategy']

const emptyForm = {
  title: '',
  slug: '',
  category: 'Development',
  iconName: 'Code2',
  description: '',
  detail: '',
  features: '',
  startingPrice: '',
  currency: 'USD',
  deliveryEstimate: '',
  isFeatured: false,
  isActive: true,
  order: 0,
}

export default function ServicesManagerPanel({ services, onReload, onError, onNotice }) {
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function openEdit(service) {
    setEditingId(service._id)
    setForm({
      title: service.title || '',
      slug: service.slug || '',
      category: service.category || 'Development',
      iconName: service.iconName || 'Sparkles',
      description: service.description || '',
      detail: service.detail || '',
      features: (service.features || []).join('\n'),
      startingPrice: service.startingPrice ?? '',
      currency: service.currency || 'USD',
      deliveryEstimate: service.deliveryEstimate || '',
      isFeatured: Boolean(service.isFeatured),
      isActive: service.isActive !== false,
      order: service.order ?? 0,
    })
    setShowForm(true)
  }

  async function saveService(event) {
    event.preventDefault()
    setSaving(true)
    onError('')
    onNotice('')
    const payload = {
      ...form,
      features: form.features.split('\n').map((item) => item.trim()).filter(Boolean),
      startingPrice: form.startingPrice === '' ? null : Number(form.startingPrice),
      order: Number(form.order) || 0,
    }
    try {
      if (editingId) {
        await apiRequest(`/api/services/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) })
        onNotice('Service updated in catalog.')
      } else {
        await apiRequest('/api/services', { method: 'POST', body: JSON.stringify(payload) })
        onNotice('New service published to catalog.')
      }
      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm)
      await onReload()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not save service.')
    } finally {
      setSaving(false)
    }
  }

  async function removeService(serviceId, title) {
    if (!window.confirm(`Delete "${title}" from the catalog?`)) return
    onError('')
    onNotice('')
    try {
      await apiRequest(`/api/services/${serviceId}`, { method: 'DELETE' })
      onNotice('Service removed.')
      await onReload()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not delete service.')
    }
  }

  return (
    <section className="portal-panel">
      <div className="portal-panel-heading">
        <div>
          <span className="section-kicker"><span>Dynamic catalog</span></span>
          <h2>Manage services <small>{services.length}</small></h2>
        </div>
        <div className="panel-heading-actions">
          <button className="button button-primary button-compact" type="button" onClick={openCreate}>
            <Plus size={14} /> Add service
          </button>
          <Layers size={19} />
        </div>
      </div>

      {showForm && (
        <form className="subpanel-form" onSubmit={saveService}>
          <div className="subpanel-form-head">
            <h3>{editingId ? 'Edit service' : 'Create new service'}</h3>
            <button className="icon-button" type="button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={16} /></button>
          </div>
          <div className="subpanel-form-grid">
            <label className="form-field"><span>Title *</span><input value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} required minLength={2} maxLength={120} /></label>
            <label className="form-field"><span>Slug (auto if blank)</span><input value={form.slug} onChange={(e) => setForm((c) => ({ ...c, slug: e.target.value }))} placeholder="e.g. cloud-consulting" /></label>
            <label className="form-field">
              <span>Category</span>
              <select value={form.category} onChange={(e) => setForm((c) => ({ ...c, category: e.target.value }))}>
                {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </label>
            <label className="form-field">
              <span>Icon</span>
              <select value={form.iconName} onChange={(e) => setForm((c) => ({ ...c, iconName: e.target.value }))}>
                {serviceIconNames.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="form-field"><span>Starting price (optional)</span><input type="number" min="0" step="0.01" value={form.startingPrice} onChange={(e) => setForm((c) => ({ ...c, startingPrice: e.target.value }))} placeholder="e.g. 499" /></label>
            <label className="form-field"><span>Currency</span><input value={form.currency} onChange={(e) => setForm((c) => ({ ...c, currency: e.target.value.toUpperCase() }))} maxLength={3} /></label>
            <label className="form-field"><span>Delivery estimate</span><input value={form.deliveryEstimate} onChange={(e) => setForm((c) => ({ ...c, deliveryEstimate: e.target.value }))} placeholder="e.g. 2–4 weeks" /></label>
            <label className="form-field"><span>Sort order</span><input type="number" min="0" max="9999" value={form.order} onChange={(e) => setForm((c) => ({ ...c, order: e.target.value }))} /></label>
            <label className="form-field form-field-wide"><span>Short description *</span><textarea rows="2" value={form.description} onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))} required minLength={10} maxLength={320} /></label>
            <label className="form-field form-field-wide"><span>Full detail page copy *</span><textarea rows="3" value={form.detail} onChange={(e) => setForm((c) => ({ ...c, detail: e.target.value }))} required minLength={15} maxLength={2000} /></label>
            <label className="form-field form-field-wide"><span>Key features (one per line)</span><textarea rows="3" value={form.features} onChange={(e) => setForm((c) => ({ ...c, features: e.target.value }))} placeholder={'Responsive build\nSEO ready\nOngoing support'} /></label>
          </div>
          <div className="checkbox-row">
            <label className="project-visibility"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((c) => ({ ...c, isFeatured: e.target.checked }))} /> Feature on Home page</label>
            <label className="project-visibility"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((c) => ({ ...c, isActive: e.target.checked }))} /> Active (visible publicly)</label>
          </div>
          <div className="subpanel-form-actions">
            <button className="button button-primary button-compact" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create service'}</button>
            <button className="button button-outline button-compact" type="button" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="catalog-admin-list">
        {services.map((service) => (
          <article className="catalog-admin-row" key={service._id || service.slug}>
            <div>
              <div className="request-title-row">
                <h3>{service.title}</h3>
                <span className="service-category-tag">{service.category}</span>
                {service.isFeatured && <span className="mini-badge mini-badge-blue">Featured</span>}
                {service.isActive === false && <span className="mini-badge mini-badge-muted">Hidden</span>}
              </div>
              <p>{service.description}</p>
              <div className="request-meta">
                <span>/{service.slug}</span>
                {service.deliveryEstimate && <span>{service.deliveryEstimate}</span>}
                {service.startingPrice !== null && service.startingPrice !== undefined && (
                  <span>From {formatMoney(service.startingPrice, service.currency)}</span>
                )}
              </div>
            </div>
            <div className="row-actions">
              <button className="button button-outline button-compact" type="button" onClick={() => openEdit(service)}>
                <Pencil size={13} /> Edit
              </button>
              {service._id && (
                <button className="icon-button icon-button-danger" type="button" onClick={() => removeService(service._id, service.title)} aria-label={`Delete ${service.title}`}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
