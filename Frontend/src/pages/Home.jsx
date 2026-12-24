import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Hero from '../components/Hero.jsx'
import ServiceCard from '../components/ServiceCard.jsx'
import { useServices } from '../hooks/useServices.js'
import { apiRequest } from '../lib/api.js'

const principles = [
  { icon: Compass, title: 'A clear direction', text: 'We start by understanding your goals and making the next step easier to see.' },
  { icon: Lightbulb, title: 'Thoughtful by design', text: 'Useful ideas and considered details guide every decision we make together.' },
  { icon: ShieldCheck, title: 'A partner you can rely on', text: 'Straightforward communication and dependable work, from first brief to handoff.' },
]

export default function Home() {
  const { services } = useServices({ featured: true })
  const [reviews, setReviews] = useState([])
  const [averageRating, setAverageRating] = useState(null)

  useEffect(() => {
    apiRequest('/api/reviews', { skipAuth: true })
      .then((result) => {
        if (Array.isArray(result.reviews)) {
          setReviews(result.reviews)
          setAverageRating(result.averageRating ?? null)
        }
      })
      .catch(() => {
        // Keep clean empty state when reviews API/DB is offline
      })
  }, [])

  return (
    <>
      <Hero />
      <section className="intro-section section-pad" id="intro">
        <div className="container intro-layout">
          <div className="section-kicker"><span>01</span> A better way forward</div>
          <div className="intro-content">
            <h2 className="section-heading">Big ideas deserve<br /><span>a thoughtful digital home.</span></h2>
            <div className="intro-bottom">
              <p>
                Whether you&apos;re starting from scratch or ready for a change, Duo Studio
                brings strategy, creativity, and technology together to help you move forward.
              </p>
              <Link className="text-link" to="/about">Get to know us <ArrowUpRight size={16} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="services-section section-pad section-tint">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <div className="section-kicker"><span>02</span> What we can do together</div>
              <h2 className="section-heading">Digital services,<br /><span>made for real life.</span></h2>
            </div>
            <p className="section-aside">The right mix of creative and technical support, shaped around what you need—not a one-size-fits-all package.</p>
          </div>
          <div className="service-grid">
            {services.slice(0, 6).map((service, index) => <ServiceCard key={service.id} service={service} index={index} />)}
          </div>
          <div className="section-action">
            <Link className="button button-outline" to="/services">See all services <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      <section className="approach-section section-pad">
        <div className="container approach-layout">
          <div className="approach-heading">
            <div className="section-kicker"><span>03</span> The Duo Studio difference</div>
            <h2 className="section-heading">Good work starts<br />with <span>good people.</span></h2>
            <p>We keep the process human, the advice clear, and the work focused on what matters to you.</p>
            <Link className="text-link" to="/about">More about our approach <ArrowUpRight size={16} /></Link>
          </div>
          <div className="principle-list">
            {principles.map(({ icon: Icon, title, text }, index) => (
              <article className="principle-item" key={title}>
                <span className="principle-number">0{index + 1}</span>
                <span className="principle-icon"><Icon size={20} strokeWidth={1.8} /></span>
                <div><h3>{title}</h3><p>{text}</p></div>
                <Check className="principle-check" size={17} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="trust-section">
        <div className="container trust-inner">
          <div className="trust-mark"><Sparkles size={21} /></div>
          <div className="trust-copy">
            <span className="eyebrow eyebrow-light">A note on our work</span>
            <h2>Honest work.<br /><span>No made-up numbers.</span></h2>
            <p>We&apos;re building our story alongside the people we work with. Verified milestones and client stories appear here as completed projects are approved.</p>
          </div>
          <div className="trust-placeholder">
            <span>{reviews.length ? 'Verified client feedback' : 'Our story, in progress'}</span>
            <strong>{averageRating ? `${averageRating} / 5.0 average rating` : 'Growing with purpose'}</strong>
            <small>{reviews.length ? `Based on ${reviews.length} approved review${reviews.length === 1 ? '' : 's'}` : 'Verified updates coming soon'}</small>
            <div className="placeholder-rule"><i /></div>
          </div>
        </div>
      </section>

      <section className="testimonial-section section-pad">
        <div className="container testimonial-layout">
          <div>
            <div className="section-kicker"><span>04</span> Good things take collaboration</div>
            <h2 className="section-heading">Let the work<br /><span>speak for itself.</span></h2>
          </div>
          {reviews.length ? (
            <div className="verified-reviews-grid">
              {reviews.slice(0, 3).map((review) => (
                <article className="verified-review-card" key={review._id}>
                  <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={14} fill={n <= review.rating ? '#f59e0b' : 'none'} color={n <= review.rating ? '#f59e0b' : '#cbd5e1'} />
                    ))}
                  </div>
                  <h3>{review.title}</h3>
                  <p>“{review.comment}”</p>
                  <div className="review-author">
                    <strong>{review.authorName}</strong>
                    <span>{review.company || review.service || 'Verified client'}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="testimonial-placeholder">
              <div className="quote-mark">“</div>
              <p>Verified client stories appear here once clients submit reviews on completed projects and our team approves them.</p>
              <span>Client feedback powered by MongoDB</span>
            </div>
          )}
        </div>
      </section>

      <section className="final-cta">
        <div className="container final-cta-inner">
          <div>
            <span className="eyebrow eyebrow-light">Ready when you are</span>
            <h2>Let&apos;s make your<br /><span>next step count.</span></h2>
          </div>
          <Link className="button button-white" to="/contact">Start a conversation <ArrowUpRight size={17} /></Link>
        </div>
      </section>
    </>
  )
}
