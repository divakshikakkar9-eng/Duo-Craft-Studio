import { ArrowLeft, ArrowRight, Check, Clock3, MoveUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { formatMoney, useServices } from '../hooks/useServices.js'

export default function ServiceDetail() {
  const { serviceId } = useParams()
  const { services, loading } = useServices()
  const service = services.find((item) => (item.slug || item.id) === serviceId)

  if (loading && !service) {
    return <div className="portal-loading">Loading service details…</div>
  }

  if (!service) {
    return (
      <section className="page-hero">
        <div className="container page-hero-content">
          <div className="section-kicker"><span>Service not found</span></div>
          <h1>Let&apos;s find<br /><span>the right direction.</span></h1>
          <Link className="button button-primary" to="/services">Browse services <ArrowRight size={16} /></Link>
        </div>
      </section>
    )
  }

  const Icon = service.icon
  const related = services.filter((item) => (item.slug || item.id) !== (service.slug || service.id)).slice(0, 3)
  const priceLabel = service.startingPrice !== null && service.startingPrice !== undefined
    ? `Starting from ${formatMoney(service.startingPrice, service.currency)}`
    : ''
  const contactHref = `/contact?service=${encodeURIComponent(service.title)}`

  return (
    <>
      <section className="page-hero page-hero-detail">
        <div className="container page-hero-content">
          <Link className="back-link" to="/services"><ArrowLeft size={15} /> All services</Link>
          <div className="detail-icon"><Icon size={23} /></div>
          <div className="section-kicker"><span>{service.category}</span> Duo Studio</div>
          <h1>{service.title.split(' ').slice(0, -1).join(' ')}<br /><span>{service.title.split(' ').slice(-1)}</span></h1>
          <p>{service.description}</p>
          {(service.deliveryEstimate || priceLabel) && (
            <div className="detail-meta-strip">
              {service.deliveryEstimate && <span><Clock3 size={14} /> Typical timeline: {service.deliveryEstimate}</span>}
              {priceLabel && <span>{priceLabel}</span>}
            </div>
          )}
          <Link className="button button-primary" to={contactHref}>Tell us what you need <MoveUpRight size={16} /></Link>
        </div>
      </section>
      <section className="detail-content section-pad">
        <div className="container detail-layout">
          <div>
            <div className="section-kicker"><span>A thoughtful approach</span></div>
            <h2 className="section-heading">Built around<br /><span>your real needs.</span></h2>
          </div>
          <div className="detail-description">
            <p>{service.detail}</p>
            <ul>{service.features.map((feature) => <li key={feature}><Check size={17} /> {feature}</li>)}</ul>
            <Link className="button button-dark" to={contactHref}>Start a conversation <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>
      <section className="related-services section-pad section-tint">
        <div className="container">
          <div className="section-heading-row"><h2 className="section-heading">You might also<br /><span>be interested in.</span></h2><Link className="text-link" to="/services">All services <ArrowRight size={16} /></Link></div>
          <div className="service-grid">
            {related.map((item) => (
              <article className="service-card" key={item.id}>
                <div className="service-card-top"><span className="service-icon"><item.icon size={21} /></span><span className="service-category">{item.category}</span></div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <Link className="text-link" to={`/services/${item.slug || item.id}`}>Explore service <MoveUpRight size={16} /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
