import { useState } from 'react'
import { ArrowUpRight, Bell, Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import useAuth from '../context/useAuth.js'

const links = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Contact', to: '/contact' },
]

export default function Navbar() {
  const { user, unreadCount } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="site-header">
      <nav className="nav-shell container" aria-label="Main navigation">
        <Link className="brand" to="/" aria-label="Duo Studio home" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">Duo <span>Studio</span><small>digital services</small></span>
        </Link>

        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-links"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <div className={`nav-content${menuOpen ? ' is-open' : ''}`} id="primary-links">
          <div className="nav-links">
            {links.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={closeMenu}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                {label}
              </NavLink>
            ))}
          </div>
          {user ? (
            <div className="nav-user-actions">
              <Link
                className="nav-bell"
                to="/portal?tab=notifications"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                onClick={closeMenu}
              >
                <Bell size={17} />
                {unreadCount > 0 && <span className="nav-bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </Link>
              <Link className="nav-login" to="/portal/profile" onClick={closeMenu}>Profile</Link>
              <Link className="button button-dark nav-cta" to="/portal" onClick={closeMenu}>
                My workspace <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
              <Link className="nav-login" to="/login" onClick={closeMenu}>Sign in</Link>
              <Link className="button button-dark nav-cta" to="/contact" onClick={closeMenu}>
                Let&apos;s talk <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
