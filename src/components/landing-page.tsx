'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { academy, type BookingDefaults } from '@/content/academy';
import { consentWording } from '@/lib/enquiries/schema';

type Book = (defaults?: BookingDefaults, trigger?: HTMLButtonElement) => void;

function BookButton({ children, book, defaults, className = 'btn' }: { children: React.ReactNode; book: Book; defaults?: BookingDefaults; className?: string }) {
  return <button type="button" className={className} onClick={event => book(defaults, event.currentTarget)}>{children}</button>;
}

function Logo() {
  return <a className="logo" href="#top" aria-label="SLV Academy home"><span className="mark"><svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M5 12l15-7 15 7-15 7L5 12z" fill="#fff"/><path d="M10 17v10c6 5 14 5 20 0V17l-10 5-10-5z" fill="#9be0c8"/><path d="M35 13v11" stroke="#f6c768" strokeWidth="2" strokeLinecap="round"/></svg></span><span>SLV Academy<br/><small>Learn with clarity</small></span></a>;
}

function Header({ book }: { book: Book }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <>
    <div className="announcement" id="top"><span>Admissions {academy.admissionsYear}</span> &nbsp;·&nbsp; Online &amp; classroom coaching in Bengaluru</div>
    <header className="wrap nav"><Logo/><nav id="nav" className={menuOpen ? 'open' : undefined} aria-label="Main navigation">{academy.navigation.map(item => <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</a>)}</nav><BookButton book={book}>Book free demo</BookButton><button className="menu" type="button" aria-label="Toggle navigation" aria-controls="nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>☰</button></header>
  </>;
}

function Hero({ book }: { book: Book }) {
  return <section className="hero"><div className="wrap hero-inner"><div>
    <span className="pill"><span className="dot"/> Admissions open · {academy.admissionsYear}</span>
    <h1>Concepts first.<br/>Confidence <em>always.</em></h1>
    <p>Personalised coaching for Class 7–12, board exams and competitive exam preparation. Build a deeper understanding, one concept at a time.</p>
    <div className="actions"><BookButton book={book}>Book a free demo</BookButton><a className="btn light" href="#programmes">Explore programmes</a></div>
    <div className="hero-contact"><a href={academy.phoneHref}>Call {academy.phoneDisplay}</a><a href={academy.whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp enquiries</a></div>
    <a className="rating-hero" href="#reviews"><span className="stars" aria-label="Five stars">★★★★★</span><strong>{academy.rating.score}/5</strong><span>{academy.rating.count}</span></a>
    <div className="subline"><span><b>✓</b> Small batches</span><span><b>✓</b> Online &amp; offline</span><span><b>✓</b> Individual attention</span></div>
  </div><div className="scene"><img className="art" src="/images/student-learning.svg" alt="Illustration of a student learning with notes, science diagrams and books"/><div className="scene-tag"><div className="mini">✓</div><div>Learn at your pace<small>Individual doubt support</small></div></div><div className="float"><div className="sun">✦</div><div><strong>Small batch coaching</strong><small>Learn · Practice · Improve</small></div></div></div></div></section>;
}

function TrustStrip() {
  return <div className="trust"><div className="wrap"><div><strong>Built for curious minds.</strong><span>From school fundamentals to exam readiness.</span></div><div className="fact"><i>◎</i><div><strong>CBSE · ICSE · ISC</strong><span>Also Karnataka board</span></div></div><div className="fact"><i>⌂</i><div><strong>Jayanagar 4th Block</strong><span>Bengaluru · 560011</span></div></div><div className="fact"><i>◉</i><div><strong>Live online classes</strong><span>Learn from anywhere</span></div></div></div></div>;
}

function ClassPicker({ book }: { book: Book }) {
  const [grade, setGrade] = useState(10);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % academy.grades.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + academy.grades.length) % academy.grades.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = academy.grades.length - 1;
    else return;
    event.preventDefault();
    setGrade(academy.grades[next]);
    tabRefs.current[next]?.focus();
  };
  return <div className="class-picker"><div><div className="eyebrow">Find your batch</div><h3 className="class-picker-title">Choose your class</h3><div className="class-tabs" role="tablist" aria-label="Choose class">{academy.grades.map((value, index) => <button key={value} type="button" role="tab" id={`grade-tab-${value}`} aria-selected={grade === value} aria-controls="class-panel" tabIndex={grade === value ? 0 : -1} ref={element => { tabRefs.current[index] = element; }} onClick={() => setGrade(value)} onKeyDown={event => onTabKeyDown(event, index)}>Class {value}</button>)}</div></div><div className="class-details" id="class-panel" role="tabpanel" aria-labelledby={`grade-tab-${grade}`} tabIndex={0}><h3>Class {grade} coaching</h3><p><strong>Subjects:</strong> {grade <= 10 ? 'Mathematics and Science' : 'Physics, Mathematics and online Chemistry'}</p><p><strong>Boards:</strong> CBSE, ICSE, ISC and Karnataka — as applicable to your class</p><p><strong>Batch timings:</strong> Contact us to confirm availability.</p><BookButton book={book} defaults={{ course: `Class ${grade}` }}>Ask about this batch</BookButton></div></div>;
}

function Programmes({ book }: { book: Book }) {
  return <section className="section" id="programmes"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Our programmes</div><h2>Find the right path for you.</h2><p className="lead">Strong foundations, focused board preparation and a structured approach to competitive exams.</p></div><BookButton book={book} className="btn light">Talk to an advisor</BookButton></div><div className="programs">{academy.programmes.map(programme => <article className="course" key={programme.title}><span className="symbol">{programme.symbol}</span><h3>{programme.title}</h3><p>{programme.description}</p><BookButton book={book} defaults={{ course: programme.title }} className="course-link">Enquire about this course</BookButton></article>)}</div><ClassPicker book={book}/></div></section>;
}

function LearningModes({ book }: { book: Book }) {
  return <section className="section mode" id="learning"><div className="wrap"><div className="eyebrow">Flexible learning</div><h2>Your goals. Your way to learn.</h2><p className="lead">Choose an environment that works for your schedule and learning style.</p><div className="mode-grid">{academy.modes.map((mode, index) => <article className={`mode-card${index === 0 ? ' primary' : ''}`} key={mode.mode}><div className="mode-icon">{mode.symbol}</div><h3>{mode.title}</h3><p>{mode.description}</p><ul>{mode.benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul><BookButton book={book} defaults={{ mode: mode.mode }} className={index === 0 ? 'btn light' : 'btn'}>{mode.action}</BookButton></article>)}</div></div></section>;
}

function Approach() {
  return <section className="section" id="why"><div className="wrap"><div className="eyebrow">The SLV approach</div><h2>Understanding comes before marks.</h2><p className="lead">A focused learning experience designed to help students build independence, confidence and exam readiness.</p><div className="why-grid">{academy.approach.map(item => <div key={item.title}><h3>{item.title}</h3><p>{item.description}</p></div>)}</div></div></section>;
}

function Faculty({ book }: { book: Book }) {
  return <section className="section" id="faculty"><div className="wrap"><div className="eyebrow">Meet your teacher</div><h2>Expert guidance. Real connection.</h2><p className="lead">Get to know the teacher behind SLV Academy’s concept-first online tuition.</p><div className="faculty-layout"><div className="faculty-portrait has-photo"><img className="faculty-portrait-photo" src="/images/rashmikar-roy.webp" width="1198" height="1196" alt="Rashmikar Roy standing outdoors in a dark suit" loading="lazy" decoding="async"/><div className="faculty-portrait-caption"><strong>{academy.faculty.name}</strong><small>Faculty · SLV Academy</small></div></div><div className="faculty-info"><span className="pill">Online &amp; classroom coaching</span><h3>{academy.faculty.name}</h3><p>{academy.faculty.description}</p><div className="tags">{academy.faculty.subjects.map(subject => <span key={subject}>{subject}</span>)}</div><div className="faculty-quote">{academy.faculty.quote}</div><BookButton book={book} defaults={{ mode: 'Online' }}>Try a class with Roy sir</BookButton></div></div></div></section>;
}

function Reviews() {
  return <section className="section reviews-section" id="reviews"><div className="wrap"><div className="reviews-head"><div><div className="eyebrow">Student &amp; parent stories</div><h2>What families say about SLV.</h2><p className="lead">Conceptual learning, personal support and a student-friendly atmosphere — in the words of our community.</p></div><div className="review-total"><span className="stars" aria-label="Five stars">★★★★★</span><br/><strong>{academy.rating.score}</strong> / 5<small>{academy.rating.count}</small></div></div><div className="review-grid">{academy.reviews.map(review => <article className={`review${'featured' in review ? ' featured' : ''}`} key={review.title || review.name}><div className={'featured' in review ? 'stars' : 'eyebrow'}>{review.label}</div>{review.title ? <><h3 className="review-title">{review.title}</h3><p>{review.body}</p></> : <blockquote>{review.body}</blockquote>}<div className="review-source"><span className="avatar">{review.initial}</span><div><b>{review.name}</b>{review.source}</div></div></article>)}</div><div className="review-footer"><small>{academy.rating.provenance}</small><a className="btn light" href={academy.mapsHref} target="_blank" rel="noopener noreferrer">Find reviews on Google Maps</a></div></div></section>;
}

function AdmissionSteps() {
  return <section className="section" id="admission"><div className="wrap"><div className="eyebrow">How to get started</div><h2>From first demo to your regular class.</h2><div className="steps">{academy.steps.map((step, index) => <article className="step" key={step.title}><b>{index + 1}</b><h3>{step.title}</h3><p>{step.description}</p></article>)}</div></div></section>;
}

function CallToAction({ book }: { book: Book }) {
  return <section className="wrap"><div className="cta"><div><h2>Let’s find the right class for your child.</h2><p>Experience an SLV Academy class before deciding. Your first demo is free.</p></div><BookButton book={book} className="btn light">Schedule a free demo</BookButton></div></section>;
}

function Faq() {
  return <section className="section" id="faq"><div className="wrap faq"><div className="eyebrow">Have questions?</div><h2>Frequently asked questions</h2>{academy.faqs.map(faq => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div></section>;
}

function Contact() {
  return <section className="section" id="contact"><div className="wrap"><div className="eyebrow">Visit or get in touch</div><h2>Let’s talk about your learning goals.</h2><div className="contact-grid"><div className="contact-box"><h3>SLV Academy · Jayanagar</h3><p>Jayanagar 4th Block, Bengaluru, Karnataka 560011</p><p><strong>Centre hours:</strong> 11 am – 7 pm, daily (please confirm before visiting).</p><p><a href={academy.mapsHref} target="_blank" rel="noopener noreferrer">Find us on Google Maps</a></p></div><div className="contact-box"><h3>Admissions enquiries</h3><p>Discuss your class, subject needs, fees, batch timings and online or offline options.</p><div className="actions contact-actions"><a className="btn" href={academy.phoneHref}>Call {academy.phoneDisplay}</a><a className="btn light" href={academy.whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp</a></div></div></div></div></section>;
}

function Footer({ book }: { book: Book }) {
  return <><footer><div className="wrap"><div><strong>SLV Academy</strong><p>Concepts first. Confidence always.</p><div className="footnote">Jayanagar 4th Block, Bengaluru · Online &amp; offline</div></div><div><strong>Explore</strong><p><a href="#programmes">Programmes</a> &nbsp; <a href="#learning">Learning modes</a></p><div className="footnote">© 2026 SLV Academy · Website concept</div></div></div></footer><div className="mobile-actions" aria-label="Quick contact"><a href={academy.phoneHref}>Call</a><a href={academy.whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp</a><BookButton book={book} className="mobile-book">Book demo</BookButton></div></>;
}

function BookingDialog({ dialogRef, defaults, onClose }: { dialogRef: React.RefObject<HTMLDialogElement | null>; defaults: BookingDefaults; onClose: () => void }) {
  const [complete, setComplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const requestKey = useRef<string | null>(null);
  const inFlight = useRef(false);
  const handleClose = () => { setComplete(false); setError(''); setFieldErrors([]); if (!inFlight.current) requestKey.current = null; onClose(); };
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current || complete) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const params = new URLSearchParams(window.location.search);
    const body = {
      studentName: String(data.get('student') || ''), guardianMobile: String(data.get('phone') || ''),
      programme: String(data.get('course') || ''), preferredMode: String(data.get('mode') || ''),
      guardianConsent: data.get('consent') === 'on', leadSource: 'landing_demo_modal',
      utmSource: params.get('utm_source') || undefined, utmMedium: params.get('utm_medium') || undefined,
      utmCampaign: params.get('utm_campaign') || undefined,
    };
    requestKey.current ??= crypto.randomUUID();
    inFlight.current = true;
    setSubmitting(true); setError(''); setFieldErrors([]);
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': requestKey.current },
        body: JSON.stringify(body),
      });
      const result = await response.json() as { error?: string; fields?: string[] };
      if (!response.ok) {
        if (response.status === 422 || response.status === 409) requestKey.current = null;
        setFieldErrors(result.fields || []);
        setError(result.error || 'We could not submit your enquiry. Please try again.');
        return;
      }
      if (dialogRef.current?.open) setComplete(true);
    } catch { setError('We could not submit your enquiry. Please try again.'); }
    finally { inFlight.current = false; setSubmitting(false); }
  };
  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]')];
    if (controls.length === 0) return;
    const current = controls.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey
      ? (current <= 0 ? controls.length - 1 : current - 1)
      : (current + 1) % controls.length;
    event.preventDefault();
    controls[next].focus();
  };
  return <dialog id="booking" ref={dialogRef} aria-labelledby="booking-title" onClose={handleClose} onKeyDown={handleDialogKeyDown}><div className="dialog-top"><div><div className="eyebrow">Start your learning journey</div><h2 id="booking-title">Book a free demo class</h2></div><button className="close" type="button" aria-label="Close dialog" onClick={() => dialogRef.current?.close()}>×</button></div><p className="dialog-description">Tell us a little about your learning needs.</p>{!complete ? <form className="form-grid" onSubmit={handleSubmit}><label>Student name<input required name="student" placeholder="Enter student name" autoComplete="off" minLength={2} maxLength={120} aria-invalid={fieldErrors.includes('studentName')}/></label><label>Parent / guardian mobile number<input required name="phone" type="tel" inputMode="tel" maxLength={18} placeholder="Enter mobile number" autoComplete="tel" aria-invalid={fieldErrors.includes('guardianMobile')}/></label><label>Programme<select required name="course" defaultValue={defaults.course || ''} key={`course-${defaults.course || ''}`}><option value="">Select your programme</option>{academy.courseOptions.map(option => <option key={option}>{option}</option>)}</select></label><label>Preferred mode<select required name="mode" defaultValue={defaults.mode || ''} key={`mode-${defaults.mode || ''}`}><option value="">Select learning mode</option><option>Online</option><option>Offline</option></select></label><label className="consent-label"><input required type="checkbox" name="consent"/><span>{consentWording}</span></label>{error && <p className="form-error" role="alert">{error}</p>}<button type="submit" className="btn" disabled={submitting}>{submitting ? 'Sending enquiry…' : 'Send enquiry'}</button></form> : <div className="success visible" role="status" tabIndex={-1} ref={element => element?.focus()}><strong>Enquiry received.</strong><p>Thank you. SLV Academy will contact you about your enquiry. A demo class has not been confirmed yet.</p><button className="btn" type="button" onClick={() => dialogRef.current?.close()}>Done</button></div>}</dialog>;
}

export function LandingPage() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [defaults, setDefaults] = useState<BookingDefaults>({});
  const [dialogVersion, setDialogVersion] = useState(0);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialogVersion === 0 || !dialog) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    const unlockScroll = () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
    };
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    dialog.addEventListener('close', unlockScroll);
    return () => {
      dialog.removeEventListener('close', unlockScroll);
      unlockScroll();
    };
  }, [dialogVersion]);
  const book: Book = (selected, trigger) => { lastTriggerRef.current = trigger || null; setDefaults(selected || {}); setDialogVersion(value => value + 1); };
  return <><Header book={book}/><main><Hero book={book}/><TrustStrip/><Programmes book={book}/><LearningModes book={book}/><Approach/><Faculty book={book}/><Reviews/><AdmissionSteps/><CallToAction book={book}/><Faq/><Contact/></main><Footer book={book}/><BookingDialog dialogRef={dialogRef} defaults={defaults} onClose={() => { setDefaults({}); lastTriggerRef.current?.focus({ preventScroll: true }); }}/></>;
}
