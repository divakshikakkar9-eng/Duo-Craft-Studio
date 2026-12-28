import { useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import ServiceCard from '../components/ServiceCard.jsx'
import { serviceCategories, useServices } from '../hooks/useServices.js'

export default function Services() {
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const { services, loading, source, error } = useServices({ category, search })

  return (
    <>
      <section className="page-hero page-hero-services">
        <div className="container page-hero-content">
          <div className="section-kicker"><span>Our services</span> Made to work together</div>
          <h1>Everything digital,<br /><span>with you in mind.</span></h1>
          <p>Choose the support you need today. We&apos;ll help you find a practical path to what comes next.</p>
        </div>
      </section>
      <section className="services-page section-pad">
        <div className="container">
          <div className="services-page-intro">
            <div>
              <div className="section-kicker"><span>Explore the possibilities</span>{source === 'api' && <span className="live-catalog-pill">Live catalog</span>}</div>
              <h2 className="section-heading">One partner.<br /><span>Many ways to move forward.</span></h2>
            </div>
            <p>Prices are starting estimates in INR. We confirm the final scope and quote with you on WhatsApp before work begins.</p>
          </div>

          <div className="services-toolbar">
            <div className="category-pills" role="tablist" aria-label="Filter services by category">
              {serviceCategories.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={category === item}
                  className={`category-pill${category === item ? ' is-active' : ''}`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <label className="search-input-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search services…"
                aria-label="Search services"
              />
            </label>
          </div>

          {!loading && error && <p className="catalog-status-warning" role="status">{error}</p>}

          {loading ? (
            <p className="portal-empty">Loading services…</p>
          ) : services.length ? (
            <div className="service-grid service-grid-all">
              {services.map((service, index) => <ServiceCard key={service.id} service={service} index={index} />)}
            </div>
          ) : (
            <div className="empty-filter-state">
              <p>No services matched your filter. Try a different keyword or view all categories.</p>
              <button className="button button-outline" type="button" onClick={() => { setCategory('All'); setSearch('') }}>
                Reset filters
              </button>
            </div>
          )}

          <div className="service-question">
            <span>Not sure where to start?</span>
            <p>Tell us what you have in mind and we&apos;ll help you figure out a good next step.</p>
            <Link className="text-link" to="/contact">Talk to us <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>
    </>
  )
}
