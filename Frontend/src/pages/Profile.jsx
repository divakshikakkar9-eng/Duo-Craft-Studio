import { useState } from 'react'
import { ArrowLeft, KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import useAuth from '../context/useAuth.js'
import { apiRequest, setStoredToken } from '../lib/api.js'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    company: user?.company || '',
  })
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' })
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const minPwdLength = user?.role === 'client' ? 8 : 12

  async function saveProfile(event) {
    event.preventDefault()
    setSavingProfile(true)
    setProfileStatus({ type: '', message: '' })
    try {
      const result = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      })
      updateUser(result.user)
      setProfileStatus({ type: 'success', message: 'Your profile has been updated.' })
    } catch (error) {
      setProfileStatus({ type: 'error', message: error instanceof Error ? error.message : 'Could not update profile.' })
    } finally {
      setSavingProfile(false)
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    setPasswordStatus({ type: '', message: '' })
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus({ type: 'error', message: 'New passwords do not match.' })
      return
    }
    setSavingPassword(true)
    try {
      const result = await apiRequest('/api/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      })
      if (result.token) setStoredToken(result.token)
      if (result.user) updateUser(result.user)
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setPasswordStatus({ type: 'success', message: 'Your password has been changed.' })
    } catch (error) {
      setPasswordStatus({ type: 'error', message: error instanceof Error ? error.message : 'Could not change password.' })
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <>
      <section className="project-detail-hero">
        <div className="container project-detail-hero-inner">
          <Link className="back-link" to="/portal"><ArrowLeft size={15} /> Back to workspace</Link>
          <div className="project-detail-title">
            <div>
              <span className="eyebrow eyebrow-light"><ShieldCheck size={14} /> Account settings · {user.role}</span>
              <h1>Your profile</h1>
              <p>Manage your contact details and account security.</p>
            </div>
            <span className="portal-role">{user.email}</span>
          </div>
        </div>
      </section>

      <section className="portal-content">
        <div className="container profile-grid">
          <article className="portal-panel">
            <div className="portal-panel-heading">
              <div><span className="section-kicker"><span>Personal details</span></span><h2>Profile information</h2></div>
              <UserRound size={19} />
            </div>
            <form className="stacked-form" onSubmit={saveProfile}>
              <label className="form-field">
                <span>Full name</span>
                <input value={profileForm.name} onChange={(e) => setProfileForm((c) => ({ ...c, name: e.target.value }))} required minLength={2} maxLength={100} />
              </label>
              <label className="form-field">
                <span>Email address (read-only)</span>
                <input value={user.email} disabled />
              </label>
              <label className="form-field">
                <span>Phone number</span>
                <input type="tel" value={profileForm.phone} onChange={(e) => setProfileForm((c) => ({ ...c, phone: e.target.value }))} maxLength={30} placeholder="Optional" />
              </label>
              <label className="form-field">
                <span>Company / organization</span>
                <input value={profileForm.company} onChange={(e) => setProfileForm((c) => ({ ...c, company: e.target.value }))} maxLength={120} placeholder="Optional" />
              </label>
              {profileStatus.message && <p className={`form-status ${profileStatus.type}`} role="status">{profileStatus.message}</p>}
              <button className="button button-primary" type="submit" disabled={savingProfile}>
                <Save size={15} /> {savingProfile ? 'Saving…' : 'Save changes'}
              </button>
            </form>
          </article>

          <article className="portal-panel">
            <div className="portal-panel-heading">
              <div><span className="section-kicker"><span>Security</span></span><h2>Change password</h2></div>
              <KeyRound size={19} />
            </div>
            <form className="stacked-form" onSubmit={changePassword}>
              <label className="form-field">
                <span>Current password</span>
                <input type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((c) => ({ ...c, currentPassword: e.target.value }))} required />
              </label>
              <label className="form-field">
                <span>New password</span>
                <input type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((c) => ({ ...c, newPassword: e.target.value }))} required minLength={minPwdLength} maxLength={128} placeholder={`At least ${minPwdLength} characters`} />
              </label>
              <label className="form-field">
                <span>Confirm new password</span>
                <input type="password" autoComplete="new-password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((c) => ({ ...c, confirmPassword: e.target.value }))} required minLength={minPwdLength} maxLength={128} />
              </label>
              {passwordStatus.message && <p className={`form-status ${passwordStatus.type}`} role="status">{passwordStatus.message}</p>}
              <button className="button button-dark" type="submit" disabled={savingPassword}>
                <KeyRound size={15} /> {savingPassword ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </article>
        </div>
      </section>
    </>
  )
}
