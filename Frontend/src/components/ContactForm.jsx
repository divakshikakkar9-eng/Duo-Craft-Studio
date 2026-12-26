
import { useState } from 'react'
import { ArrowRight, LoaderCircle, MessageCircle } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import useAuth from '../context/useAuth.js'
import { useServices } from '../hooks/useServices.js'
import { apiRequest } from '../lib/api.js'

const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')

const emptyDraft = {
  name: null,
  email: null,
  phone: null,
  service: null,
  message: '',
}

export default function ContactForm() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const { services } = useServices()
  const preselectedService = searchParams.get('service') || ''

  const [draft, setDraft] = useState(emptyDraft)
  const [status, setStatus] = useState({ type: '', message: '' })
  const [submitting, setSubmitting] = useState(false)

  const form = {
    name: draft.name ?? user?.name ?? '',
    email: draft.email ?? user?.email ?? '',
    phone: draft.phone ?? user?.phone ?? '',
    service: draft.service ?? preselectedService,
    message: draft.message,
  }

  function handleChange(event) {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))

    if (status.message) {
      setStatus({ type: '', message: '' })
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus({ type: '', message: '' })
    setSubmitting(true)

    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      })

      setDraft({ ...emptyDraft })

      setStatus({
        type: 'success',
        message: user?.role === 'client'
          ? 'Your enquiry is saved and linked to your client workspace.'
          : 'Your message has been received. We’ll be in touch.',
      })
    } catch (error) {
      setStatus({
        type: 'error',
        message: error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  function sendOrderToWhatsApp(event) {
    if (!event.currentTarget.form?.reportValidity()) return
    if (!whatsappNumber) {
      setStatus({ type: 'error', message: 'WhatsApp ordering is not configured yet. Please email us instead.' })
      return
    }

    setStatus({ type: '', message: '' })
    const message = [
      'Hello DigitalX, I would like to place an order.',
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      form.phone && `Phone: ${form.phone}`,
      `Service: ${form.service || 'Not sure yet'}`,
      `Project details: ${form.message}`,
      'Please confirm the scope, final price, and payment instructions.',
    ].filter(Boolean).join('\n')

    window.open(
      `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>

      <div className="form-grid">

        <label className="form-field">
          <span>Full name <b>*</b></span>
          <input
            name="name"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            required
            minLength={2}
            maxLength={100}
            placeholder="Your name"
          />
        </label>

        <label className="form-field">
          <span>Email address <b>*</b></span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            required
            maxLength={254}
            placeholder="you@example.com"
          />
        </label>

        <label className="form-field">
          <span>Phone number</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={handleChange}
            maxLength={30}
            placeholder="Optional"
          />
        </label>

        <label className="form-field">
          <span>Service you&apos;re interested in</span>
          <select
            name="service"
            value={form.service}
            onChange={handleChange}
          >
            <option value="">Select a service</option>

            {services.map((service) => (
              <option key={service.id} value={service.title}>
                {service.title}
              </option>
            ))}

            <option value="Not sure yet">
              Not sure yet
            </option>
          </select>
        </label>

        <label className="form-field form-field-wide">
          <span>Tell us about your project <b>*</b></span>

          <textarea
            name="message"
            value={form.message}
            onChange={handleChange}
            required
            minLength={10}
            maxLength={2000}
            rows="5"
            placeholder="What are you looking to create or improve?"
          />

          <small>{form.message.length}/2000</small>
        </label>

      </div>

      {status.message && (
        <p
          className={`form-status ${status.type}`}
          role="status"
          aria-live="polite"
        >
          {status.message}
        </p>
      )}

      <div className="form-submit-row">

        <button
          className="button button-primary"
          type="submit"
          disabled={submitting}
        >
          {submitting ? (
            <>
              Sending
              <LoaderCircle className="spin" size={16} />
            </>
          ) : (
            <>
              Send your message
              <ArrowRight size={16} />
            </>
          )}
        </button>

        {whatsappNumber && (
          <button className="whatsapp-button" type="button" onClick={sendOrderToWhatsApp}>
            <MessageCircle size={16} />
            Order via WhatsApp
          </button>
        )}

        <span>
          WhatsApp opens with these details filled in. Review them and press Send to place your order.
        </span>

      </div>

    </form>
  )
}
