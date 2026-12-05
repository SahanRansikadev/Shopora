'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Boxes,
  Check, ChevronDown, ChevronLeft, ChevronRight, Globe2, HeartHandshake, Layers3,
  Menu, Package, Search, ShieldCheck, ShoppingBag, ShoppingCart, Store,
  Users, X, Zap, Code2, Database, Cloud, GitBranch, MonitorSmartphone,
  Mail, Sparkles, Target, Eye, TrendingUp, CircleHelp, BarChart3,
} from 'lucide-react';
import { copy, type Language } from '@/lib/translations';

const heroImages = [
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2000&q=85',
  'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2000&q=85',
  'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=2000&q=85',
];

const techIcons = [Code2, Layers3, BadgeCheck, Zap, Database, Boxes, Cloud, GitBranch];
const advantageIcons = [Search, TrendingUp, ShoppingBag, ShieldCheck, BarChart3, HeartHandshake];
const featureIcons = [Users, Search, Store, ShoppingCart, Package, Boxes, BadgeCheck, ShieldCheck];
const roleIcons = [ShoppingBag, Store, ShieldCheck];
const navIds = ['home', 'about', 'how-it-works', 'technology', 'advantages', 'market-demand', 'features', 'contact'];

function Brand() {
  return <a href="#home" className="brand-mark" aria-label="Shopora home"><span className="brand-symbol"><ShoppingBag size={21} strokeWidth={2.4} /></span><span>shopora<span className="brand-dot">.</span></span></a>;
}

function SectionHeading({ eyebrow, title, text, light = false }: { eyebrow: string; title: string; text?: string; light?: boolean }) {
  return <div className={`section-heading ${light ? 'section-heading-light' : ''}`}><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>;
}

export default function ShoporaLanding() {
  const [lang, setLang] = useState<Language>('en');
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const t = copy[lang];

  useEffect(() => {
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % heroImages.length), 5600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const goTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main>
      <div className="announcement"><Sparkles size={14} /><span>{t.announcement}</span><span className="announcement-link" onClick={() => goTo('about')}>{lang === 'en' ? 'Discover Shopora' : 'Shopora හඳුනාගන්න'} <ArrowRight size={13} /></span></div>
      <header className="site-header">
        <div className="container nav-wrap">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            {t.nav.map((label, i) => <button key={navIds[i]} onClick={() => goTo(navIds[i])} className={i === 0 ? 'nav-link active' : 'nav-link'}>{label}</button>)}
          </nav>
          <div className="nav-actions">
            <button className="language-toggle" onClick={() => setLang(lang === 'en' ? 'si' : 'en')} aria-label="Change language"><Globe2 size={16} /><span>{lang === 'en' ? 'සිංහල' : 'English'}</span><ChevronDown size={13} /></button>
            <Link className="nav-signin" href="/signin">{lang === 'en' ? 'Sign in' : 'පිවිසෙන්න'}</Link>
            <Link className="nav-signup" href="/signup">{lang === 'en' ? 'Sign up' : 'ලියාපදිංචි වන්න'} <ArrowUpRight size={15} /></Link>
            <button className="nav-cta" onClick={() => goTo('contact')}>{lang === 'en' ? 'Let’s talk' : 'අප හා කතා කරන්න'} <ArrowUpRight size={15} /></button>
            <button className="mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen} aria-controls="mobile-navigation">{menuOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
        <AnimatePresence>
          {menuOpen && <motion.nav id="mobile-navigation" className="mobile-nav" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} aria-label="Mobile navigation">
            {t.nav.map((label, i) => <button key={navIds[i]} onClick={() => goTo(navIds[i])}>{label}<ArrowUpRight size={15} /></button>)}
            <Link href="/signin">{lang === 'en' ? 'Sign in' : 'පිවිසෙන්න'} <ArrowUpRight size={15} /></Link>
            <Link className="mobile-signup" href="/signup">{lang === 'en' ? 'Sign up' : 'ලියාපදිංචි වන්න'} <ArrowUpRight size={15} /></Link>
            <button className="mobile-language" onClick={() => setLang(lang === 'en' ? 'si' : 'en')}><Globe2 size={16} /> {lang === 'en' ? 'සිංහලට මාරු වන්න' : 'Switch to English'}</button>
          </motion.nav>}
        </AnimatePresence>
      </header>

      <section id="home" className="hero-section">
        <div className="hero-image-layer">
          <AnimatePresence mode="wait">
            <motion.div key={slide} className="hero-image" style={{ backgroundImage: `url(${heroImages[slide]})` }} initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1 }} />
          </AnimatePresence>
        </div>
        <div className="hero-overlay" />
        <div className="container hero-content-wrap">
          <motion.div className="hero-content" initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.75, ease: 'easeOut' }}>
            <div className="hero-pill"><span className="pulse-dot" />{t.heroEyebrow}</div>
            <AnimatePresence mode="wait">
              <motion.div key={`${lang}-${slide}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
                <h1>{slide === 0 ? t.heroTitle : t.heroSlides[slide][0]}</h1>
                <p className="hero-description">{slide === 0 ? t.heroDescription : t.heroSlides[slide][1]}</p>
              </motion.div>
            </AnimatePresence>
            <div className="hero-buttons"><button className="button button-primary" onClick={() => goTo('about')}>{t.explore} <ArrowUpRight size={17} /></button><button className="button button-glass" onClick={() => goTo('how-it-works')}>{t.learn} <ArrowDown size={16} /></button></div>
            <div className="hero-trust">{t.trust.map((item, i) => <span key={item}><Check size={14} />{item}</span>)}</div>
          </motion.div>
          <div className="hero-controls"><div className="hero-counter"><strong>0{slide + 1}</strong><span />0{heroImages.length}</div><div className="hero-dots">{heroImages.map((_, i) => <button key={i} aria-label={`Show slide ${i + 1}`} aria-pressed={slide === i} className={slide === i ? 'hero-dot selected' : 'hero-dot'} onClick={() => setSlide(i)} />)}</div><div className="hero-arrows"><button aria-label="Previous slide" onClick={() => setSlide((slide + heroImages.length - 1) % heroImages.length)}><ChevronLeft size={18} /></button><button aria-label="Next slide" onClick={() => setSlide((slide + 1) % heroImages.length)}><ChevronRight size={18} /></button></div></div>
        </div>
        <div className="hero-bottom-fade" />
      </section>

      <section className="quick-facts"><div className="container quick-facts-grid">{t.stats.map(([number, label], i) => <div className="quick-fact" key={number}><span className="quick-number">{number}</span><span>{label}</span><ArrowUpRight size={16} /></div>)}</div></section>

      <section id="about" className="section about-section"><div className="container about-grid">
        <motion.div className="about-visual" initial={{ opacity: 0, x: -28 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.65 }}>
          <div className="about-photo-main"><div className="photo-caption"><span className="caption-icon"><ShoppingBag size={18} /></span><span><strong>Shopora</strong><small>{lang === 'en' ? 'A world of choice' : 'තේරීම් රැසක ලෝකයක්'}</small></span></div></div>
          <div className="about-photo-small" />
          <div className="about-floating-card"><div className="floating-icon"><Globe2 size={20} /></div><strong>{lang === 'en' ? 'One connected world' : 'එකම සම්බන්ධිත ලෝකයක්'}</strong><span>{lang === 'en' ? 'Buyers · Sellers · Ideas' : 'ගැනුම්කරුවන් · විකුණුම්කරුවන් · අදහස්'}</span></div>
          <div className="visual-decoration" />
        </motion.div>
        <motion.div className="about-copy" initial={{ opacity: 0, x: 28 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.65 }}>
          <span className="eyebrow">{t.aboutLabel}</span><h2>{t.aboutTitle}</h2><p className="lead-copy">{t.aboutText}</p>
          <div className="mission-vision"><div><div className="mini-icon"><Target size={18} /></div><h3>{t.missionTitle}</h3><p>{t.mission}</p></div><div><div className="mini-icon"><Eye size={18} /></div><h3>{t.visionTitle}</h3><p>{t.vision}</p></div></div>
          <button className="text-link" onClick={() => goTo('how-it-works')}>{lang === 'en' ? 'See how the platform works' : 'වේදිකාව ක්‍රියා කරන ආකාරය බලන්න'} <ArrowRight size={17} /></button>
        </motion.div>
      </div></section>

      <section id="how-it-works" className="section soft-section"><div className="container"><SectionHeading eyebrow={t.howLabel} title={t.howTitle} text={t.howText} />
        <div className="roles-grid">{t.roles.map((role, i) => { const Icon = roleIcons[i]; return <motion.article className="role-card" key={role.title} initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12, duration: 0.55 }}><div className="role-card-top"><div className="role-icon"><Icon size={23} /></div><span>0{i + 1}</span></div><h3>{role.title}</h3><p>{role.desc}</p><ul>{role.points.map(point => <li key={point}><Check size={15} />{point}</li>)}</ul><div className="role-card-line" /></motion.article>; })}</div>
      </div></section>

      <section id="technology" className="section technology-section"><div className="container"><SectionHeading eyebrow={t.techLabel} title={t.techTitle} text={t.techText} />
        <div className="tech-grid">{t.tech.map(([name, desc], i) => { const Icon = techIcons[i]; return <motion.div className="tech-card" key={name} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 4) * 0.07, duration: 0.45 }}><div className="tech-icon"><Icon size={23} /></div><div><h3>{name}</h3><p>{desc}</p></div><span className="tech-index">0{i + 1}</span></motion.div>; })}</div>
        <div className="stack-note"><div className="stack-note-icon"><MonitorSmartphone size={21} /></div><p>{lang === 'en' ? 'A modern, modular stack designed to support a responsive web experience and future platform capabilities.' : 'ප්‍රතිචාරාත්මක වෙබ් අත්දැකීමක් සහ අනාගත වේදිකා හැකියාවන් සඳහා සැලසුම් කළ නවීන තාක්ෂණික පද්ධතියක්.'}</p></div>
      </div></section>

      <section id="advantages" className="section soft-section"><div className="container"><SectionHeading eyebrow={t.advantageLabel} title={t.advantageTitle} text={t.advantageText} />
        <div className="advantages-grid">{t.advantages.map(([title, desc], i) => { const Icon = advantageIcons[i]; return <motion.article className="advantage-card" key={title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.1 }}><div className="advantage-icon"><Icon size={22} /></div><h3>{title}</h3><p>{desc}</p><span className="advantage-number">0{i + 1}</span></motion.article>; })}</div>
      </div></section>

      <section id="market-demand" className="section demand-section"><div className="container demand-layout"><motion.div className="demand-copy" initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}><span className="eyebrow eyebrow-light">{t.demandLabel}</span><h2>{t.demandTitle}</h2><p>{t.demandText}</p><div className="demand-highlight"><TrendingUp size={21} /><span>{lang === 'en' ? 'Designed around evolving digital shopping and business needs.' : 'වෙනස් වන ඩිජිටල් සාප්පු සවාරි සහ ව්‍යාපාරික අවශ්‍යතා මත පදනම්ව.'}</span></div></motion.div>
          <div className="demand-cards">{t.demandCards.map(([title, desc], i) => <motion.div className="demand-card" key={title} initial={{ opacity: 0, x: 22 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }}><span>0{i + 1}</span><h3>{title}</h3><p>{desc}</p></motion.div>)}</div>
        </div></section>

      <section id="features" className="section features-section"><div className="container"><SectionHeading eyebrow={t.featuresLabel} title={t.featuresTitle} text={t.featuresText} />
        <div className="features-grid">{t.features.map(([title, desc], i) => { const Icon = featureIcons[i]; return <motion.div className="feature-item" key={title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 4) * 0.07 }}><div className="feature-icon"><Icon size={20} /></div><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight className="feature-arrow" size={17} /></motion.div>; })}</div>
      </div></section>

      <section className="cta-section"><div className="container"><div className="cta-panel"><div className="cta-orb cta-orb-one" /><div className="cta-orb cta-orb-two" /><div className="cta-content"><span className="eyebrow eyebrow-light">SHOPORA MARKETPLACE</span><h2>{t.ctaTitle}</h2><p>{t.ctaText}</p><button className="button button-white" onClick={() => goTo('contact')}>{t.ctaButton} <ArrowUpRight size={17} /></button></div><div className="cta-art"><div className="cta-art-circle"><ShoppingBag size={76} strokeWidth={1.15} /></div><div className="cta-art-chip chip-one"><Store size={17} /></div><div className="cta-art-chip chip-two"><HeartHandshake size={18} /></div><div className="cta-art-chip chip-three"><Package size={17} /></div></div></div></div></section>

      <section id="contact" className="section contact-section"><div className="container contact-layout"><div className="contact-copy"><span className="eyebrow">{t.contactLabel}</span><h2>{t.contactTitle}</h2><p>{t.contactText}</p><div className="contact-detail"><div className="contact-icon"><Mail size={20} /></div><div><strong>{lang === 'en' ? 'Start a conversation' : 'සංවාදයක් ආරම්භ කරමු'}</strong><span>{lang === 'en' ? 'Use your preferred email app to reach the team.' : 'කණ්ඩායම සම්බන්ධ කර ගැනීමට ඔබේ විද්‍යුත් තැපැල් යෙදුම භාවිතා කරන්න.'}</span></div></div></div>
        <div className="contact-card"><div className="contact-card-icon"><CircleHelp size={25} /></div><h3>{lang === 'en' ? 'Let’s build connections.' : 'සම්බන්ධතා ගොඩනඟමු.'}</h3><p>{lang === 'en' ? 'Have a project question, partnership idea or feedback? We’re ready to listen.' : 'ව්‍යාපෘතිය පිළිබඳ ප්‍රශ්නයක්, සහයෝගීතා අදහසක් හෝ ප්‍රතිචාරයක් තිබේද? අපි සවන් දීමට සූදානම්.'}</p><a className="button button-primary contact-button" href="mailto:hello@shopora.com?subject=Hello%20Shopora">{t.contactButton} <ArrowUpRight size={17} /></a><small>{lang === 'en' ? 'Replace hello@shopora.com with your official contact email before launch.' : 'ප්‍රකාශනයට පෙර hello@shopora.com වෙනුවට ඔබේ නිල විද්‍යුත් තැපැල් ලිපිනය යොදන්න.'}</small></div>
      </div></section>

      <footer className="site-footer"><div className="container"><div className="footer-main"><div className="footer-brand"><Brand /><p>{t.footerText}</p><div className="footer-social"><a href="#contact" aria-label="Contact Shopora"><Mail size={17} /></a><a href="#home" aria-label="Back to top"><ArrowUpRight size={17} /></a></div></div><div className="footer-links"><div><h4>{t.footerExplore}</h4><button onClick={() => goTo('about')}>{t.nav[1]}</button><button onClick={() => goTo('how-it-works')}>{t.nav[2]}</button><button onClick={() => goTo('advantages')}>{t.nav[4]}</button></div><div><h4>{t.footerPlatform}</h4><button onClick={() => goTo('technology')}>{t.nav[3]}</button><button onClick={() => goTo('features')}>{t.nav[6]}</button><button onClick={() => goTo('contact')}>{t.nav[7]}</button></div></div><div className="footer-note"><span className="footer-globe"><Globe2 size={20} /></span><strong>{lang === 'en' ? 'A world of choice.' : 'තේරීම් රැසක ලෝකයක්.'}</strong><p>{lang === 'en' ? 'One connected marketplace for the next generation of commerce.' : 'අනාගත වාණිජ්‍යය සඳහා එකම සම්බන්ධිත වෙළඳපොළක්.'}</p></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Shopora. {t.footerRights}</span><span>{lang === 'en' ? 'Designed for a connected world.' : 'සම්බන්ධිත ලෝකයක් වෙනුවෙන් නිර්මාණය කර ඇත.'}</span><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>{lang === 'en' ? 'Back to top' : 'ඉහළට යන්න'} ↑</button></div></div></footer>
    </main>
  );
}
