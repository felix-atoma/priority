import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUpRight, MapPin, Menu, Moon, Phone, Sun, X } from 'lucide-react'
import { graphQL } from './api'
import AdminDashboard from './AdminDashboard'
import HomePage from './HomePage'
import InterestPopup from './InterestPopup'
import SitePage from './SitePage'
import RequestSpinner from './RequestSpinner'
import type { Job, SiteSettings } from './types'
export default function App(){
 const [darkTheme,setDarkTheme]=useState(()=>{try{return localStorage.getItem('priority-theme')==='dark'}catch{return false}})
 const [menu,setMenu]=useState(false),[notice,setNotice]=useState(''),[jobs,setJobs]=useState<Job[]>([]),[loadingJobs,setLoadingJobs]=useState(true),[route]=useState(window.location.pathname.replace(/\/$/,'')||'/'),[site,setSite]=useState<SiteSettings>({companyName:'Priority Plus Company',location:'Assin Foso, Ghana',destination:'United Arab Emirates',ghanaPhone:'+233 59 101 0523',uaePhone:'+971 55 852 5007',recruitmentFocus:'Recruiting skilled and unskilled labour from Ghana for opportunities in the United Arab Emirates.',seoTitle:'Priority Plus Company | Ghana to UAE Recruitment',seoDescription:'Priority Plus Company connects skilled and unskilled workers in Ghana with recruitment opportunities in the United Arab Emirates.',seoKeywords:'Ghana recruitment agency, UAE jobs for Ghanaians, skilled labour, unskilled labour',publicUrl:'',logoImageUrl:'/priority-plus-logo.jpeg',homeHeroImageUrl:'https://hr.bbhworld.com/images/photos/workshop-session-1600.webp',interiorHeroImageUrl:'https://hr.bbhworld.com/images/photos/workshop-session-1600.webp'})
 const loadJobs=async(search='',place='',cat='')=>{setLoadingJobs(true);try{const data=await graphQL<{jobs:Job[]}>(`query Jobs($search:String,$location:String,$category:String){jobs(search:$search,location:$location,category:$category){id title company location category type description featured sample}}`,{search,location:place,category:cat});setJobs(data.jobs);setNotice('')}catch(error){setNotice(error instanceof Error?error.message:'Could not load vacancies. Please try again.')}finally{setLoadingJobs(false)}}
 useEffect(()=>{void loadJobs()},[])
 useEffect(()=>{document.documentElement.classList.toggle('dark-theme',darkTheme);try{localStorage.setItem('priority-theme',darkTheme?'dark':'light')}catch{}} ,[darkTheme])
 useEffect(()=>{
  const selector='.hero-content,.search-row,.vacancy-heading,.vacancy-card,.intro-grid,.audience-card,.services-heading,.service-card,.quote-inner,.contact-grid,.footer-main,.reference-hero-copy,.reference-hero-visual,.reference-section-heading,.reference-service-card,.reference-who-card,.reference-why-title,.reference-reason,.reference-step,.reference-contact-copy,.reference-contact-form,.reference-final-cta-inner,.reference-footer-column,.interior-hero .wrap,.interior-intro,.steps-grid article,.form-panel,.story-grid,.mission-grid article,.contact-information,.admin-login-card,.admin-header,.admin-sidebar,.admin-title,.admin-panel,.admin-job-row,.enquiry-row,.admin-footer'
  const targets=new Set<Element>()
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('is-revealed');observer?.unobserve(entry.target)}
  }),{threshold:.14,rootMargin:'0px 0px -36px 0px'})
  const addTargets=(root:ParentNode)=>{
   root.querySelectorAll(selector).forEach(element=>{
    if(targets.has(element))return
    targets.add(element)
    element.classList.add('scroll-reveal')
    if(observer)observer.observe(element)
    else element.classList.add('is-revealed')
   })
  }
  document.documentElement.classList.add('motion-ready')
  addTargets(document)
  const mutations=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
   if(node instanceof Element){if(node.matches(selector))addTargets(node.parentNode||document);addTargets(node)}
  })))
  mutations.observe(document.body,{childList:true,subtree:true})
  return()=>{observer?.disconnect();mutations.disconnect();document.documentElement.classList.remove('motion-ready')}
 },[route])
 useEffect(()=>{void graphQL<{siteSettings:SiteSettings}>(`query { siteSettings { companyName location destination ghanaPhone uaePhone recruitmentFocus seoTitle seoDescription seoKeywords publicUrl logoImageUrl homeHeroImageUrl interiorHeroImageUrl } }`).then(data=>setSite(data.siteSettings)).catch(()=>undefined)},[])
 useEffect(()=>{const imageUrl=new URL(site.interiorHeroImageUrl,window.location.origin).toString();document.documentElement.style.setProperty('--site-interior-image',`url("${imageUrl}")`)},[site.interiorHeroImageUrl])
 useEffect(()=>{const names:Record<string,string>={'/employers':'Employer recruitment services','/job-seekers':'UAE jobs for Ghanaian workers','/about':'About Priority Plus Company','/services':'Recruitment and travel services','/contact':'Contact Priority Plus Company'};document.title=`${names[route]||site.seoTitle} | ${site.companyName}`;const meta=(name:string,content:string,property=false)=>{let element=document.head.querySelector<HTMLMetaElement>(property?`meta[property="${name}"]`:`meta[name="${name}"]`);if(!element){element=document.createElement('meta');property?element.setAttribute('property',name):element.setAttribute('name',name);document.head.append(element)}element.content=content};meta('description',site.seoDescription);meta('keywords',site.seoKeywords);meta('og:title',document.title,true);meta('og:description',site.seoDescription,true);meta('og:type','website',true);meta('og:locale','en_GH',true);meta('og:image',new URL(site.logoImageUrl||'/priority-plus-logo.jpeg',window.location.origin).toString(),true);meta('robots',route==='/admin'?'noindex,nofollow':'index,follow');let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}canonical.href=`${site.publicUrl||window.location.origin}${route==='/'?'':route}`;let schema=document.getElementById('priority-plus-schema') as HTMLScriptElement|null;if(!schema){schema=document.createElement('script');schema.id='priority-plus-schema';document.head.append(schema)}schema.type='application/ld+json';schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'EmploymentAgency',name:site.companyName,address:{'@type':'PostalAddress',addressLocality:'Assin Foso',addressCountry:'GH'},telephone:[site.ghanaPhone,site.uaePhone],areaServed:{'@type':'Country',name:site.destination},url:site.publicUrl||window.location.origin,description:site.seoDescription})},[site,route])
 const contact=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const form=e.currentTarget;const data=new FormData(form);const val=(key:string)=>String(data.get(key)||'');const enc=(s:string)=>JSON.stringify(s);const details=[...data.entries()].filter(([name])=>!['name','email','phone','interest','message'].includes(name)).map(([name,value])=>`${name}: ${String(value)}`);const message=[val('message'),...details].filter(Boolean).join('\n');setNotice('Sending your enquiry...');try{await graphQL('mutation { submitEnquiry(input:{name:'+enc(val('name'))+',email:'+enc(val('email'))+',phone:'+enc(val('phone'))+',interest:'+enc(val('interest'))+',message:'+enc(message)+'}){id}}');setNotice('Thanks. Your enquiry has been recorded.');form.reset()}catch(error){setNotice(error instanceof Error?error.message:'Your enquiry could not be sent. Please try again.')}}
 const logoUrl=site.logoImageUrl||'/priority-plus-logo.jpeg'
 if(route==='/admin')return <><RequestSpinner/><AdminDashboard logoUrl={logoUrl}/></>
 const nav=route==="/"?[["Home","/"],["About","/about"],["Services","#services"],["Who We Help","#who-we-help"],["For Employers","/employers"],["For Job Seekers","/job-seekers"],["Contact","#consultation"]]:[["Home","/"],["For Employers","/employers"],["For Job Seekers","/job-seekers"],["About","/about"],["Services","/services"],["Contact","/contact"]]
 return <>
 <RequestSpinner/>
 <div className="topline"><div className="wrap topline-inner"><span>{site.location} · Recruitment to {site.destination}</span><div><a href={`tel:${site.ghanaPhone.replace(/[^\d+]/g, "")}`}>Ghana: {site.ghanaPhone}</a><a href={`tel:${site.uaePhone.replace(/[^\d+]/g, "")}`}>UAE: {site.uaePhone}</a></div></div></div>
 <header className="header"><div className="wrap nav-row"><a className="brand" href="/"><img src={logoUrl} alt="Priority Plus Company logo"/></a><nav className={menu?'nav-links open':'nav-links'}>{nav.map(([label,href])=><a href={href} onClick={()=>setMenu(false)} key={label}>{label}</a>)}<a className="nav-cta" href={route==="/"?"#consultation":"/contact"}>Request consultation <ArrowUpRight size={16}/></a></nav><button className="theme-toggle" onClick={()=>setDarkTheme(value=>!value)} aria-label={darkTheme?"Use light theme":"Use dark theme"}>{darkTheme?<Sun size={17}/>:<Moon size={17}/>}</button><button className="menu-toggle" onClick={()=>setMenu(!menu)} aria-label="Toggle menu">{menu?<X/>:<Menu/>}</button></div></header>
  {route==="/"?<HomePage site={site} jobs={jobs} loading={loadingJobs} notice={notice} onSearch={(term,place,cat)=>void loadJobs(term,place,cat)} onEnquiry={contact}/>:<SitePage route={route} jobs={jobs} loading={loadingJobs} settings={site} notice={notice} onSearch={(term,place,cat)=>void loadJobs(term,place,cat)} onEnquiry={contact}/>}
 <footer className="reference-footer">
  <div className="wrap reference-footer-grid">
   <div className="reference-footer-brand"><a href="/"><img src={logoUrl} alt="Priority Plus Company"/></a><p>{site.companyName} connects employers with talent and supports candidates exploring opportunities in {site.destination}.</p><span>{site.location}</span></div>
   <div className="reference-footer-column"><strong>Recruitment</strong><a href="/employers">For employers</a><a href="/job-seekers">For job seekers</a><a href="/job-seekers#jobs">Search opportunities</a><a href="/job-seekers#candidate-pool">Submit your CV</a></div>
   <div className="reference-footer-column"><strong>Company</strong><a href="/about">About Priority Plus</a><a href="/services">Our services</a><a href="/contact">Contact</a><a href="/admin">Admin dashboard</a></div>
   <div className="reference-footer-column"><strong>Services</strong><a href="/employers">Overseas recruitment</a><a href="/employers">Workforce sourcing</a><a href="/services">Travel services</a><a href="/services">Import and export</a></div>
   <div className="reference-footer-column reference-footer-contact"><strong>Get in touch</strong><a href={`tel:${site.ghanaPhone.replace(/[^\d+]/g, "")}`}><Phone size={14}/>Ghana: {site.ghanaPhone}</a><a href={`tel:${site.uaePhone.replace(/[^\d+]/g, "")}`}><Phone size={14}/>UAE: {site.uaePhone}</a><span><MapPin size={14}/>{site.location}</span><a href={route==="/"?"#consultation":"/contact"}>Request a consultation <ArrowUpRight size={14}/></a></div>
  </div>
  <div className="wrap reference-footer-bottom"><span>© 2026 {site.companyName}. All rights reserved.</span><a href="#top" onClick={event=>{event.preventDefault();window.scrollTo({top:0,behavior:"smooth"})}}>Back to top <ArrowUpRight size={14}/></a></div>
 </footer>
 <InterestPopup/>
 </>}
