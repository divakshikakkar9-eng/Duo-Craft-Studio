import { ArrowRight, Check, Compass, HeartHandshake, Lightbulb, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

const values = [
  { icon: Check, title: 'Quality', text: 'Careful work, considered details, and a standard we are proud to put our name to.' },
  { icon: Lightbulb, title: 'Innovation', text: 'Curiosity and fresh thinking help us find better ways to solve familiar problems.' },
  { icon: ShieldCheck, title: 'Reliability', text: 'Clear expectations, honest conversations, and follow-through you can count on.' },
  { icon: HeartHandshake, title: 'Customer satisfaction', text: 'Your goals guide the work. We listen, collaborate, and make room for feedback.' },
]

const steps = [
  { number: '01', title: 'Listen & understand', text: 'We get to know your goals, your audience, and what success looks like to you.' },
  { number: '02', title: 'Plan the right approach', text: 'Together, we shape a clear scope and practical path forward—without the jargon.' },
  { number: '03', title: 'Create & collaborate', text: 'We build in thoughtful steps, sharing progress and inviting your input as we go.' },
  { number: '04', title: 'Launch & support', text: 'We help you make the most of what we create and talk through what comes next.' },
]

export default function About() {
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero-content">
          <div className="section-kicker"><span>Our story</span> Duo Studio</div>
          <h1>Good ideas,<br /><span>made possible.</span></h1>
          <p>We bring people, creativity, and technology together to make digital feel a little more human.</p>
        </div>
      </section>

      <section className="about-intro section-pad">
        <div className="container about-intro-layout">
          <span className="about-stamp"><Sparkles size={23} /> A little more<br />possible</span>
          <div>
            <div className="section-kicker"><span>Who we are</span></div>
            <h2 className="section-heading">Digital should feel<br /><span>clear, useful, and yours.</span></h2>
            <p>Duo Studio is a digital services agency for individuals, students, startups, and businesses. We help bring ideas online with a blend of design, development, and practical digital support.</p>
            <p>We believe technology works best when it solves a real problem—and when the people using it are part of the process.</p>
          </div>
        </div>
      </section>

      <section className="mission-section section-pad section-tint">
        <div className="container mission-grid">
          <article className="mission-card">
            <span className="mission-icon"><Compass size={21} /></span>
            <span className="section-kicker">Our mission</span>
            <h2>Make digital progress feel within reach.</h2>
            <p>We aim to make thoughtful digital services approachable, useful, and tailored to the people and businesses we work with.</p>
          </article>
          <article className="mission-card mission-card-dark">
            <span className="mission-icon"><Lightbulb size={21} /></span>
            <span className="section-kicker">Our vision</span>
            <h2>A digital world shaped around people.</h2>
            <p>We want to help more good ideas find their place online through technology that is considered, inclusive, and built to last.</p>
          </article>
        </div>
      </section>

      <section className="values-section section-pad">
        <div className="container">
          <div className="section-kicker"><span>What guides us</span></div>
          <div className="section-heading-row">
            <h2 className="section-heading">Our values, in<br /><span>the way we work.</span></h2>
            <p className="section-aside">The best partnerships are grounded in trust. These principles shape how we show up and what you can expect from us.</p>
          </div>
          <div className="values-grid">
            {values.map(({ icon: Icon, title, text }) => (
              <article className="value-card" key={title}>
                <Icon size={21} strokeWidth={1.8} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="process-section section-pad section-tint">
        <div className="container">
          <div className="section-kicker"><span>How we work</span></div>
          <div className="section-heading-row">
            <h2 className="section-heading">A simple process.<br /><span>Thoughtful at every step.</span></h2>
            <p className="section-aside">No mystery, no unnecessary complexity. Just good communication and shared momentum from day one.</p>
          </div>
          <div className="process-grid">
            {steps.map((step) => (
              <article key={step.number} className="process-card">
                <span>{step.number}</span><h3>{step.title}</h3><p>{step.text}</p>
              </article>
            ))}
          </div>
          <div className="section-action"><Link className="button button-outline" to="/contact">Work with us <ArrowRight size={16} /></Link></div>
        </div>
      </section>
    </>
  )
}
