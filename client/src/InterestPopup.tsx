import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, CheckCircle2, X } from 'lucide-react'
import { graphQL } from './api'

const storageKey = 'priority-interest-popup-dismissed-at'
const reopenAfter = 30 * 24 * 60 * 60 * 1000
const interests = [
  { value: 'Hiring talent', title: 'I am an employer', detail: 'Workforce solutions and recruitment support.' },
  { value: 'Finding a job', title: 'I am looking for a job', detail: 'UAE opportunities and candidate support.' },
  { value: 'Travel and other services', title: 'Business services or partnerships', detail: 'Travel, trade, or a business partnership.' },
]

export default function InterestPopup() {
  const [open, setOpen] = useState(false)
  const [interest, setInterest] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (window.location.pathname === '/admin') return
    let dismissedAt = 0
    try { dismissedAt = Number(localStorage.getItem(storageKey) || 0) } catch { /* Storage may be disabled. */ }
    if (dismissedAt && Date.now() - dismissedAt < reopenAfter) return
    const timer = window.setTimeout(() => setOpen(true), 8000)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const close = () => {
    try { localStorage.setItem(storageKey, String(Date.now())) } catch { /* Dismiss for this page view. */ }
    setOpen(false)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!interest) { setError('Choose what you are looking for.'); return }
    setBusy(true)
    const data = new FormData(event.currentTarget)
    try {
      await graphQL(`mutation WebsiteInterest($input:EnquiryInput!){submitEnquiry(input:$input){id}}`, {
        input: {
          name: String(data.get('name') || ''),
          email: String(data.get('email') || ''),
          phone: String(data.get('phone') || ''),
          interest,
          message: 'Website visit follow-up requested. The visitor agreed to be contacted about this request.',
        },
      })
      setSubmitted(true)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Your request could not be sent. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return <div className="interest-backdrop" onClick={close}>
    <section className="interest-dialog" role="dialog" aria-modal="true" aria-labelledby="interest-title" onClick={event => event.stopPropagation()}>
      <button className="interest-close" type="button" aria-label="Close dialog" onClick={close}><X size={19}/></button>
      {submitted ? <div className="interest-success"><CheckCircle2 size={36}/><span className="eyebrow">THANK YOU</span><h2 id="interest-title">Your request is with our team.</h2><p>Priority Plus can follow up about the opportunities or services you selected.</p><button className="button button-navy" type="button" onClick={close}>Continue to the website <ArrowRight size={16}/></button></div> : <>
        <span className="eyebrow"><span/> PRIORITY PLUS COMPANY</span>
        <h2 id="interest-title">What brings you to Priority Plus?</h2>
        <p className="interest-intro">Tell us what you are looking for so our team can follow up with relevant information.</p>
        <form onSubmit={submit}>
          <fieldset className="interest-options"><legend>What are you looking for?</legend>{interests.map(option=><label className={interest===option.value?'interest-option selected':'interest-option'} key={option.value}><input type="radio" name="interestChoice" value={option.value} checked={interest===option.value} onChange={()=>setInterest(option.value)}/><span><strong>{option.title}</strong><small>{option.detail}</small></span></label>)}</fieldset>
          <div className="interest-contact-fields"><label>Full name<input name="name" autoComplete="name" required/></label><label>Email address<input name="email" type="email" autoComplete="email" required/></label><label>WhatsApp / phone (optional)<input name="phone" type="tel" autoComplete="tel" placeholder="+233..."/></label></div>
          <label className="interest-consent"><input type="checkbox" required/> I agree that Priority Plus Company may use these details to respond to my request.</label>
          <p className="interest-privacy-note">This sends a request to the Priority Plus team; it does not subscribe you to automated marketing emails.</p>
          {error&&<p className="interest-error" role="alert">{error}</p>}
          <button className="button button-gold interest-submit" disabled={busy}>{busy?'Sending...':'Send my request'} <ArrowRight size={16}/></button>
        </form>
      </>}
    </section>
  </div>
}
