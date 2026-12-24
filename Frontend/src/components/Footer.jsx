import { ArrowUpRight, MoveUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { services } from '../data/services.js'

const currentYear = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand-column">
            <Link className="brand brand-footer" to="/" aria-label="Duo Studio home">
              <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
              <span className="brand-name">Duo <span>Studio</span><small>digital services</small></span>
            </Link>
            <p>Digital ideas, thoughtfully brought to life. A flexible partner for your next step.</p>
            <p className="footer-social-placeholder">Official social links will be added when accounts are confirmed.</p>
          </div>

          <div className="footer-column">
            <h2>Explore</h2>
            <Link to="/">Home</Link>
            <Link to="/about">About us</Link>
            <Link to="/services">All services</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div className="footer-column">
            <h2>Services</h2>
            {services.slice(0, 4).map((service) => (
              <Link key={service.id} to={`/services/${service.id}`}>{service.title}</Link>
            ))}
          </div>
          <div className="footer-contact">
            <span className="footer-overline">Have a project in mind?</span>
            <Link className="footer-contact-link" to="/contact">
              Tell us about it <MoveUpRight size={18} />
            </Link>
            <p>Contact details will be shared here once confirmed.</p>
            <span className="footer-message-link">Contact details will be shared once confirmed.</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {currentYear} Duo Studio. All rights reserved.</span>
          <span>Built around your next step <ArrowUpRight size={13} /></span>
        </div>
      </div>
    </footer>
  )
}
