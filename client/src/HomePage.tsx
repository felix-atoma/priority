import type { FormEvent } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, BriefcaseBusiness, Building2, Check, ClipboardCheck, FileCheck2, Globe2, Handshake, MapPin, MessageCircle, Phone, Plane, SearchCheck, ShieldCheck, UserRoundCheck, Users, WalletCards } from 'lucide-react'
import { JobSearch } from './SitePage'
import type { Job, SiteSettings } from './types'

type Props={site:SiteSettings;jobs:Job[];loading:boolean;notice:string;onSearch:(term:string,place:string,category:string)=>void;onEnquiry:(event:FormEvent<HTMLFormElement>)=>void}

const services=[
 {n:'01',title:'Overseas recruitment',text:'Source motivated candidates in Ghana for skilled and unskilled roles in the UAE.',icon:Handshake,href:'/employers'},
 {n:'02',title:'Workforce sourcing',text:'Build dependable teams with recruitment support shaped around your staffing needs.',icon:Building2,href:'/employers'},
 {n:'03',title:'Candidate support',text:'Get guidance as you explore opportunities and prepare for your next career step.',icon:UserRoundCheck,href:'/job-seekers'},
 {n:'04',title:'Travel services',text:'Plan the next stage of your journey with practical travel assistance.',icon:Plane,href:'/services'},
 {n:'05',title:'Import & export',text:'Get support for trade enquiries and business connections across borders.',icon:WalletCards,href:'/services'},
 {n:'06',title:'Recruitment coordination',text:'Discuss role requirements, candidate screening, and hiring timelines with our team.',icon:ClipboardCheck,href:'/employers'},
]

const audiences=[
 {title:'UAE employers hiring from Ghana',text:'Find candidates for individual roles or growing workforce requirements.',icon:Building2,href:'/employers'},
 {title:'Businesses building a team',text:'Share your staffing requirements and recruitment timeline with our team.',icon:BriefcaseBusiness,href:'/employers'},
 {title:'Cross-border organisations',text:'Connect with talent and practical support across Ghana and the UAE.',icon:Globe2,href:'/employers'},
 {title:'Ghanaian job seekers',text:'Explore UAE opportunities and share your experience with Priority Plus.',icon:UserRoundCheck,href:'/job-seekers'},
]

const reasons=[
 {title:'People-first recruitment',text:'We take time to understand the people and requirements behind every opportunity.',icon:Users},
 {title:'Clear communication',text:'Know what to expect at each stage, from your first enquiry to the next step.',icon:MessageCircle},
 {title:'Cross-border experience',text:'We connect employers in the UAE with talent and services from Ghana.',icon:Globe2},
 {title:'Support through the process',text:'Get practical guidance as candidates and employers move forward.',icon:ShieldCheck},
]

const steps=[
 {label:'Workforce consultation',text:'We learn about your hiring objectives, role requirements, and expected timeline.',icon:Handshake},
 {label:'Role mapping and planning',text:'We clarify the role, required skills, location, and sourcing approach.',icon:ClipboardCheck},
 {label:'Candidate sourcing',text:'We connect your requirements with candidates in our recruitment network.',icon:Users},
 {label:'Screening and shortlisting',text:'We review candidate profiles against the qualifications and experience requested.',icon:SearchCheck},
 {label:'Interviews and selection',text:'We coordinate interviews and share candidate information for your review.',icon:UserRoundCheck},
 {label:'Selection confirmation',text:'You confirm the candidate or candidates that best fit your requirements.',icon:BadgeCheck},
 {label:'Documentation preparation',text:'We help coordinate the agreed recruitment and travel information.',icon:FileCheck2},
 {label:'Next step support',text:'Our team stays available as candidates and employers move forward.',icon:Plane},
]

export default function HomePage({site,jobs,loading,notice,onSearch,onEnquiry}:Props){
 const whatsapp=site.uaePhone.replace(/\D/g,'')
 return <main className="reference-home">
  <section className="reference-hero">
   <div className="wrap reference-hero-grid">
    <div className="reference-hero-copy">
     <span className="eyebrow"><span/> GHANA TO {site.destination.toUpperCase()}</span>
     <h1>Connecting talent<br/>with <em>new opportunity.</em></h1>
     <p>{site.recruitmentFocus} We help employers find people and candidates discover their next step.</p>
     <div className="reference-hero-actions"><a className="button button-navy" href="#consultation">Request a consultation <ArrowRight size={16}/></a><a className="button button-outline" href="#services">Explore services <ArrowUpRight size={16}/></a></div>
     <a className="reference-whatsapp" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Contact us on WhatsApp</a>
     <div className="reference-proof"><span><strong>Ghana</strong> talent network</span><i/><span><strong>UAE</strong> opportunities</span></div>
    </div>
    <div className="reference-hero-visual"><img src={site.homeHeroImageUrl} alt="A recruitment consultant working with an employer team"/><div className="hero-image-caption"><span>PEOPLE. POTENTIAL. PROGRESS.</span><strong>Moving opportunity<br/>forward, together.</strong></div><div className="hero-image-index"><ArrowDownRight size={18}/><span>01 / 08</span></div></div>
   </div>
  </section>

  <section className="home-vacancies" id="open-roles"><div className="wrap"><div className="home-vacancies-heading"><div><span className="eyebrow"><span/> CURRENT OPPORTUNITIES</span><h2>Search vacancies</h2><p>Browse current roles by job title, location, or category.</p></div><a className="text-link" href="/job-seekers">View all opportunities <ArrowUpRight size={16}/></a></div><JobSearch jobs={jobs} loading={loading} onSearch={onSearch}/>{notice&&<p className="notice" role="status">{notice}</p>}</div></section>

  <section className="reference-services" id="services"><div className="wrap"><div className="reference-section-heading"><div><span className="eyebrow"><span/> RECRUITMENT & SERVICES</span><h2>Support built around<br/>your workforce needs.</h2></div><p>From employer requirements to candidate journeys, Priority Plus helps make each next step clearer.</p></div><div className="reference-service-grid">{services.map(({n,title,text,icon:Icon,href})=><a className="reference-service-card" href={href} key={n}><div className="reference-service-top"><span className="reference-service-number">{n}</span><span className="reference-service-icon"><Icon size={21}/></span></div><h3>{title}</h3><p>{text}</p><span className="service-link">Explore service <ArrowUpRight size={15}/></span></a>)}</div></div></section>

  <section className="reference-who" id="who-we-help"><div className="wrap"><div className="reference-section-heading"><div><span className="eyebrow"><span/> WHO WE HELP</span><h2>For the people building<br/>what comes next.</h2></div><p>We work with employers planning their workforce and candidates looking for opportunities in the UAE.</p></div><div className="reference-who-grid">{audiences.map(({title,text,icon:Icon,href},index)=><a href={href} className="reference-who-card" key={title}><span className="reference-who-icon"><Icon size={22}/></span><span className="reference-who-number">0{index+1}</span><h3>{title}</h3><p>{text}</p><span className="reference-who-link">Learn more <ArrowUpRight size={15}/></span></a>)}</div></div></section>

  <section className="reference-why"><div className="wrap reference-why-grid"><div className="reference-why-title"><span className="eyebrow light">WHY PRIORITY PLUS</span><h2>Good people.<br/><em>Good process.</em><br/>Better outcomes.</h2><p>We make cross-border recruitment more personal, clear, and well supported.</p><a className="text-link light-link" href="/about">More about us <ArrowUpRight size={16}/></a></div><div className="reference-reasons">{reasons.map(({title,text,icon:Icon},index)=><article className="reference-reason" key={title}><span className="reference-reason-icon"><Icon size={20}/></span><div><div className="reference-reason-title"><span>0{index+1}</span><h3>{title}</h3></div><p>{text}</p></div></article>)}</div></div></section>

  <section className="reference-process"><div className="wrap"><div className="reference-section-heading"><div><span className="eyebrow"><span/> HOW IT WORKS</span><h2>A clear path from<br/>first conversation to placement.</h2></div><p>Every requirement is different. Our team keeps the steps visible and communication direct.</p></div><div className="reference-step-grid">{steps.map(({label,text,icon:Icon},index)=><article className="reference-step" key={label}><span className="reference-step-number">0{index+1}</span><span className="reference-step-icon"><Icon size={20}/></span><h3>{label}</h3><p>{text}</p></article>)}</div></div></section>

  <section className="reference-contact" id="consultation"><div className="wrap reference-contact-grid"><div className="reference-contact-copy"><span className="eyebrow light">TELL US WHAT YOU NEED</span><h2>Let’s find the right workforce solution.</h2><p>Share a few details and our team will follow up to discuss your recruitment needs.</p><div className="reference-contact-links"><a href={`tel:${site.ghanaPhone.replace(/[^\d+]/g,'')}`}><Phone size={15}/><span>{site.ghanaPhone}</span></a><a href={`tel:${site.uaePhone.replace(/[^\d+]/g,'')}`}><Phone size={15}/><span>{site.uaePhone}</span></a><span><MapPin size={15}/><span>{site.location}</span></span></div><p className="reference-response-note"><ShieldCheck size={16}/> Your details are used to respond to this enquiry.</p></div>
   <form className="reference-contact-form" onSubmit={onEnquiry}><span className="eyebrow">REQUEST A CONSULTATION</span><p>Fields marked * are required.</p><div className="form-row"><label>Full name *<input name="name" required autoComplete="name" placeholder="Your name"/></label><label>Company name *<input name="company" required autoComplete="organization" placeholder="Company"/></label></div><div className="form-row"><label>Work email *<input name="email" type="email" required autoComplete="email" placeholder="you@company.com"/></label><label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="Include country code"/></label></div><div className="form-row"><label>Country or business location *<input name="workLocation" required placeholder="Country or city"/></label><label>Service needed *<select name="interest" required defaultValue=""><option value="" disabled>Select a service</option><option>Hiring talent</option><option>Finding a job</option><option>Travel and other services</option></select></label></div><div className="form-row"><label>Industry<input name="industry" placeholder="Industry or sector"/></label><label>Number of employees<select name="teamSize" defaultValue=""><option value="">Select team size</option><option>1–10</option><option>11–50</option><option>51–200</option><option>201+</option></select></label></div><label>Briefly describe your requirement *<textarea name="message" rows={3} required placeholder="Roles, skills and timeline"/></label><fieldset className="contact-preference"><legend>Preferred contact method</legend><label><input type="radio" name="preferredContact" value="Email"/> Email</label><label><input type="radio" name="preferredContact" value="Phone call"/> Phone call</label><label><input type="radio" name="preferredContact" value="WhatsApp"/> WhatsApp</label></fieldset><label className="privacy-consent"><input type="checkbox" required/> I agree that Priority Plus Company may use these details to respond to my enquiry.</label><button className="button button-gold">Request consultation <ArrowRight size={16}/></button>{notice&&<p className={notice.startsWith('Thanks')?'form-success':'form-status'} role="status">{notice.startsWith('Thanks')&&<Check size={15}/>} {notice}</p>}</form>
  </div></section>

  <section className="reference-final-cta"><div className="wrap reference-final-cta-inner"><div><span className="eyebrow light">PRIORITY PLUS COMPANY</span><h2>Need staff or looking for work?</h2><p>Tell us what you need, explore current roles, or speak with our team directly.</p></div><div className="reference-final-actions"><a className="button button-gold" href="/employers">Tell us who you need <ArrowRight size={16}/></a><a className="button button-light" href="/job-seekers">Search opportunities <ArrowUpRight size={16}/></a><a className="reference-final-phone" href={`tel:${site.uaePhone.replace(/[^\d+]/g,'')}`}><Phone size={15}/>{site.uaePhone}</a></div></div></section>
 </main>
}
