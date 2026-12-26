import { useEffect, useRef, useState } from 'react'
import { Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { apiRequest } from '../lib/api.js'

const welcomeMessage = {
  role: 'assistant',
  content: 'Hi, I’m the Duo Studio AI guide. Tell me a little about your idea and I’ll help you find a useful next step.',
}

const suggestions = [
  'I need a website for my business',
  'Help me choose the right service',
  'How can I improve my online store?',
]

export default function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([welcomeMessage])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [isOpen, messages, isSending, error])

  async function sendMessage(text = input) {
    const content = text.trim()
    if (!content || isSending) return

    const userMessage = { role: 'user', content }
    const conversation = [...messages.slice(1), userMessage].slice(-8)
    setMessages((current) => [...current, userMessage])
    setInput('')
    setError('')
    setIsSending(true)

    try {
      const result = await apiRequest('/api/assistant', {
        method: 'POST',
        body: JSON.stringify({ messages: conversation }),
      })
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }])
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The AI guide could not respond. Please try again.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="ai-assistant" id="duostudio-ai-assistant">
      {isOpen && (
        <section className="ai-panel" aria-label="Duo Studio AI service guide">
          <div className="ai-header">
            <span className="ai-avatar"><Sparkles size={18} /></span>
            <div className="ai-header-copy"><strong>Duo Studio AI guide</strong><small>Here to help you find a good next step</small></div>
            <button className="ai-close" type="button" onClick={() => setIsOpen(false)} aria-label="Close AI guide"><X size={18} /></button>
          </div>

          <div className="ai-messages" aria-live="polite">
            {messages.map((message, index) => (
              <article className={`ai-message ${message.role === 'user' ? 'ai-message-user' : 'ai-message-assistant'}`} key={`${message.role}-${index}`}>
                {message.role === 'assistant' && <span className="ai-message-icon"><Bot size={14} /></span>}
                <p>{message.content}</p>
              </article>
            ))}
            {isSending && <div className="ai-typing" role="status"><span /><span /><span /><small>Thinking</small></div>}
            {error && <p className="ai-error" role="alert">{error}</p>}
            {messages.length === 1 && (
              <div className="ai-suggestions">
                <span>Try asking</span>
                {suggestions.map((suggestion) => (
                  <button type="button" key={suggestion} onClick={() => sendMessage(suggestion)} disabled={isSending}>{suggestion}</button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="ai-composer" onSubmit={(event) => { event.preventDefault(); sendMessage() }}>
            <label className="sr-only" htmlFor="ai-message">Ask Duo Studio AI</label>
            <input id="ai-message" value={input} onChange={(event) => { setInput(event.target.value); setError('') }} maxLength={1000} placeholder="Tell us what you’re planning…" disabled={isSending} />
            <button type="submit" aria-label="Send message" disabled={isSending || !input.trim()}><Send size={17} /></button>
          </form>
          <p className="ai-disclaimer">Replies use Gemini AI and can be imperfect. Don’t share sensitive information.</p>
        </section>
      )}

      <button
        className={`ai-launcher${isOpen ? ' ai-launcher-open' : ''}`}
        type="button"
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Duo Studio AI guide' : 'Open Duo Studio AI guide'}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X size={20} /> : <><MessageCircle size={19} /><span>Ask Duo Studio AI</span></>}
      </button>
    </div>
  )
}
