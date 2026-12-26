
import {
  ArrowUpRight,
  Mail,
  MessageCircle,
  Phone,
} from 'lucide-react'

import ContactForm from '../components/ContactForm.jsx'

const contactEmail = import.meta.env.VITE_CONTACT_EMAIL || ''
const contactPhone = import.meta.env.VITE_CONTACT_PHONE || ''
const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER || ''

export default function Contact() {

  const whatsappMessage = encodeURIComponent(
    "Hello DigitalX! I am interested in your services and would like to place an order. Please share the details and pricing."
  )

  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${whatsappMessage}`
    : null

  const formattedPhone = contactPhone
    ? `+${contactPhone.replace(/\D/g, '')}`
    : ''

  return (
    <>
      {/* PAGE HERO */}

      <section className="page-hero page-hero-contact">
        <div className="container page-hero-content">

          <div className="section-kicker">
            <span>Get in touch</span> We're listening
          </div>

          <h1>
            Let's start<br />
            <span>with a conversation.</span>
          </h1>

          <p>
            Share what you're working on, what you're curious about,
            or where you're feeling stuck. We'll take it from there.
          </p>

        </div>
      </section>

      {/* CONTACT SECTION */}

      <section className="contact-section section-pad">

        <div className="container contact-layout">

          {/* LEFT SIDE */}

          <div className="contact-details">

            <div className="section-kicker">
              <span>Reach out</span>
            </div>

            <h2 className="section-heading">
              A good project<br />
              <span>starts with a hello.</span>
            </h2>

            <p className="contact-lead">
              Have a project in mind?
              We'd love to hear from you.
              Contact our team directly.
            </p>

            {/* EMAIL */}

            {contactEmail && (
              <div className="contact-detail-item">

                <span>
                  <Mail size={18} />
                </span>

                <div>
                  <small>Email</small>

                  <strong>
                    <a href={`mailto:${contactEmail}`}>
                      {contactEmail}
                    </a>
                  </strong>
                </div>

              </div>
            )}

            {/* PHONE */}

            {contactPhone && (
              <div className="contact-detail-item">

                <span>
                  <Phone size={18} />
                </span>

                <div>
                  <small>Phone</small>

                  <strong>
                    <a href={`tel:+${contactPhone.replace(/\D/g, '')}`}>
                      {formattedPhone}
                    </a>
                  </strong>
                </div>

              </div>
            )}

            {/* WHATSAPP */}

            <div className="contact-social-row">

              {whatsappUrl ? (

                <a
                  className="whatsapp-button"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={18} />

                  Order via WhatsApp

                  <ArrowUpRight size={16} />
                </a>

              ) : (
                <p>Add your WhatsApp number to enable orders.</p>
              )}

              <p>
                We're always happy to discuss your next project.
              </p>

            </div>

          </div>

          {/* RIGHT SIDE */}

          <div className="contact-form-panel">

            <div className="contact-form-heading">

              <span>Tell us about it</span>

              <small>
                Fields marked <b>*</b> are required
              </small>

            </div>

            <ContactForm />

          </div>

        </div>

      </section>
    </>
  )
}
