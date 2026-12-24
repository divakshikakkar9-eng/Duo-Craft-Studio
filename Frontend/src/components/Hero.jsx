import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Code2, MousePointer2 } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Hero() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <section className="hero-section">
      <div className="hero-grid-pattern" aria-hidden="true" />
      <div className="container hero-layout">
        <motion.div
          className="hero-copy"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.65 }}
        >
          <div className="eyebrow eyebrow-light"><span className="status-dot" /> A digital partner for what&apos;s next</div>
          <h1>Your digital<br /><span>journey starts here.</span></h1>
          <p>
            Thoughtful design, dependable technology, and practical digital support—built around
            the people and ideas you care about.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/services">
              Explore services <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="button button-ghost" to="/contact">
              Get in touch <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="hero-note">
            <span className="hero-note-icon"><Check size={14} aria-hidden="true" /></span>
            <span>Clear process. Personal attention. Solutions that fit.</span>
          </div>
        </motion.div>

        <motion.div
          className="hero-art"
          aria-label="Abstract illustration of a connected digital workspace"
          role="img"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.8, delay: shouldReduceMotion ? 0 : 0.12 }}
        >
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-glow" />
          <div className="art-center">
            <div className="art-logo"><span /><span /><span /></div>
            <span>Duo Studio</span>
            <small>YOUR DIGITAL PARTNER</small>
          </div>
          <div className="art-card art-card-code">
            <span className="art-card-icon"><Code2 size={17} /></span>
            <span><strong>Build with purpose</strong><small>Thoughtful technology</small></span>
            <ArrowUpRight size={15} className="art-arrow" />
          </div>
          <div className="art-card art-card-design">
            <div className="design-swatches"><i /><i /><i /></div>
            <span><strong>Made for people</strong><small>Design that feels right</small></span>
          </div>
          <div className="art-cursor"><MousePointer2 size={21} fill="currentColor" /><span>your next idea</span></div>
          <div className="art-caption"><span className="caption-line" /> A little more possible.</div>
        </motion.div>
      </div>
      <a className="hero-scroll" href="#intro" aria-label="Scroll to explore"><ArrowDown size={16} /></a>
    </section>
  )
}
