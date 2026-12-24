import { ArrowUpRight, Mail, MessageCircle, Phone } from 'lucide-react'
import ContactForm from '../components/ContactForm.jsx'

const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER

export default function Contact() {
  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/\D/g, '')}`
    : null

  return (
    <>
      <section className="page-hero page-hero-contact">
        <div className="container page-hero-content">
          <div className="section-kicker"><span>Get in touch</span> We&apos;re listening</div>
          <h1>Let&apos;s start<br /><span>with a conversation.</span></h1>
          <p>Share what you&apos;re working on, what you&apos;re curious about, or where you&apos;re feeling stuck. We&apos;ll take it from there.</p>
        </div>
      </section>
      <section className="contact-section section-pad">
        <div className="container contact-layout">
          <div className="contact-details">
            <div className="section-kicker"><span>Reach out</span></div>
            <h2 className="section-heading">A good project<br /><span>starts with a hello.</span></h2>
            <p className="contact-lead">Tell us a little about what you need. We&apos;ll get back to you once your enquiry reaches our team.</p>
            <div className="contact-detail-list">
              <div className="contact-detail-item"><span><Mail size={18} /></span><div><small>Email</small><strong>Business email placeholder</strong></div></div>
              <div className="contact-detail-item"><span><Phone size={18} /></span><div><small>Phone</small><strong>Phone contact placeholder</strong></div></div>
            </div>
            <div className="contact-social-row">
              {whatsappUrl ? (
                <a className="whatsapp-button" href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Chat on WhatsApp <ArrowUpRight size={15} /></a>
              ) : (
                <div className="whatsapp-unavailable"><MessageCircle size={17} /><span>WhatsApp contact will be available when a business number is added.</span></div>
              )}
              <p>Social profile links will be added when official accounts are confirmed.</p>
            </div>
          </div>
          <div className="contact-form-panel">
            <div className="contact-form-heading"><span>Tell us about it</span><small>Fields marked <b>*</b> are required</small></div>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  )
}
