import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatMoney } from '../hooks/useServices.js'

export default function ServiceCard({ service, index = 0 }) {
  const Icon = service.icon
  const shouldReduceMotion = useReducedMotion()
  const priceLabel = service.startingPrice !== null && service.startingPrice !== undefined
    ? `From ${formatMoney(service.startingPrice, service.currency)}`
    : ''

  return (
    <motion.article
      className="service-card"
      initial={shouldReduceMotion ? false : { opacity: 0 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.4, delay: shouldReduceMotion ? 0 : (index % 4) * 0.07 }}
    >
      <div className="service-card-top">
        <span className="service-icon"><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></span>
        <span className="service-category">{service.category}</span>
      </div>
      <h3>{service.title}</h3>
      <p>{service.description}</p>
      {(service.deliveryEstimate || priceLabel) && (
        <div className="service-meta-row">
          {service.deliveryEstimate && (
            <span className="service-meta-pill"><Clock3 size={12} /> {service.deliveryEstimate}</span>
          )}
          {priceLabel && <span className="service-meta-price">{priceLabel}</span>}
        </div>
      )}
      <Link className="text-link" to={`/services/${service.slug || service.id}`}>
        Explore service <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </motion.article>
  )
}
