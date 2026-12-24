import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="page-hero">
      <div className="container page-hero-content">
        <div className="detail-icon"><Compass size={23} /></div>
        <div className="section-kicker"><span>404</span> Page not found</div>
        <h1>We couldn&apos;t find<br /><span>that page.</span></h1>
        <p>The link may have moved or the address might have a typo. Head back home or explore our services.</p>
        <div className="hero-actions">
          <Link className="button button-primary" to="/"><ArrowLeft size={16} /> Back to home</Link>
          <Link className="button button-ghost" to="/services">Explore services</Link>
        </div>
      </div>
    </section>
  )
}
