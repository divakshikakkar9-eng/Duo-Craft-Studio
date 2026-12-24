import { useState } from 'react'
import { ArrowRight, Building2, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth.js'

export default function AuthPage() {
  const { user, loading, signIn, signUp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const isRegister = location.pathname === '/register'
  const [form, setForm] = useState({ name: '', email: '', company: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to="/portal" replace />

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      if (isRegister) {
        await signUp(form.name, form.email, form.password, { company: form.company })
      } else {
        await signIn(form.email, form.password)
      }
      navigate('/portal', { replace: true })
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'We could not sign you in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="account-page">
      <div className="account-card">
        <div className="account-icon"><LockKeyhole size={21} /></div>
        <span className="section-kicker"><span>Duo Studio account</span></span>
        <h1>{isRegister ? 'Make room for your next big idea.' : 'Welcome back.'}</h1>
        <p>{isRegister ? 'Create a client account to send project requests, track milestones, and manage quotes.' : 'Sign in to your client or team workspace.'}</p>

        <form className="account-form" onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label className="form-field">
                <span>Your name</span>
                <span className="account-input"><UserRound size={16} /><input name="name" autoComplete="name" value={form.name} onChange={updateField} required minLength={2} maxLength={100} placeholder="Full name" /></span>
              </label>
              <label className="form-field">
                <span>Company / organization (optional)</span>
                <span className="account-input"><Building2 size={16} /><input name="company" autoComplete="organization" value={form.company} onChange={updateField} maxLength={120} placeholder="Your business or team" /></span>
              </label>
            </>
          )}
          <label className="form-field">
            <span>Email address</span>
            <span className="account-input"><Mail size={16} /><input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} placeholder="you@example.com" /></span>
          </label>
          <label className="form-field">
            <span>Password</span>
            <span className="account-input"><LockKeyhole size={16} /><input name="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={updateField} required minLength={isRegister ? 8 : undefined} maxLength={128} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} /></span>
          </label>
          {error && <p className="form-status error" role="alert">{error}</p>}
          <button className="button button-primary account-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create client account' : 'Sign in'} <ArrowRight size={16} />
          </button>
        </form>

        <p className="account-switch">
          {isRegister ? 'Already have an account?' : 'New to Duo Studio?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create a client account'}</Link>
        </p>
        <Link className="account-back" to="/">Back to Duo Studio</Link>
      </div>
    </section>
  )
}
