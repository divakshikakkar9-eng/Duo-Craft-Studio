import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import AIChatWidget from './components/AIChatWidget.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import useAuth from './context/useAuth.js'
import Home from './pages/Home.jsx'
import './App.css'

const About = lazy(() => import('./pages/About.jsx'))
const Services = lazy(() => import('./pages/Services.jsx'))
const ServiceDetail = lazy(() => import('./pages/ServiceDetail.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'))
const Portal = lazy(() => import('./pages/Portal.jsx'))
const ProjectWorkspace = lazy(() => import('./pages/ProjectWorkspace.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

function ProtectedPage({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="portal-loading">Opening your secure workspace…</div>
  return user ? children : <Navigate to="/login" replace />
}

function PageFrame() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  return (
    <>
      <Navbar />
      <main>
        <Suspense fallback={<div className="portal-loading">Loading page…</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:serviceId" element={<ServiceDetail />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />
            <Route path="/portal" element={<ProtectedPage><Portal /></ProtectedPage>} />
            <Route path="/portal/profile" element={<ProtectedPage><Profile /></ProtectedPage>} />
            <Route path="/portal/projects/:projectId" element={<ProtectedPage><ProjectWorkspace /></ProtectedPage>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <AIChatWidget />
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PageFrame />
      </BrowserRouter>
    </AuthProvider>
  )
}
