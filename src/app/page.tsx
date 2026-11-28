'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { ArrowRight, ChevronRight, Gem, LockKeyhole, Menu, Search, ShieldCheck, ShoppingCart, Sparkles, X, Zap } from 'lucide-react';

type Prompt = {
  id: string; title: string; slug: string; description: string | null;
  preview_image_url: string | null; category_id: string | null; price_kobo: number;
  categories?: { name: string }[] | null;
};
type Category = { id: string; name: string; sort_order: number };

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export default function Home() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [items, setItems] = useState<Prompt[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let alive = true;
    async function loadCatalog() {
      if (!supabase) {
        setLoadError('The catalogue connection is not configured yet.');
        setLoading(false);
        return;
      }
      const [promptResult, categoryResult] = await Promise.all([
        supabase.from('prompts')
          .select('id,title,slug,description,preview_image_url,category_id,price_kobo,categories(name)')
          .eq('status', 'published').order('created_at', { ascending: false }),
        supabase.from('categories').select('id,name,sort_order')
          .eq('is_active', true).order('sort_order', { ascending: true })
      ]);
      if (!alive) return;
      if (promptResult.error || categoryResult.error) {
        setLoadError('We could not load the gallery. Please try again shortly.');
      } else {
        setItems((promptResult.data ?? []) as Prompt[]);
        setCategories((categoryResult.data ?? []) as Category[]);
      }
      setLoading(false);
    }
    loadCatalog();
    return () => { alive = false; };
  }, []);

  const categoryNames = ['All', ...categories.map(c => c.name)];
  const filtered = useMemo(() => items.filter(item => {
    const matchesCategory = category === 'All' || item.categories?.[0]?.name === category;
    const matchesSearch = item.title.toLowerCase().includes(query.toLowerCase()) ||
      (item.description ?? '').toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesSearch;
  }), [items, category, query]);
  const active = items.find(item => item.id === selected);

  return <main>
    <header className="topbar">
      <a className="brand" href="#home"><span className="brandmark">✦</span><span><b>GildedFrame <i>AI</i></b><small>Create. Inspire. Generate.</small></span></a>
      <button className="mobileToggle" onClick={() => setMobile(!mobile)} aria-label="Toggle navigation">{mobile ? <X/> : <Menu/>}</button>
      <nav className={mobile ? 'nav open' : 'nav'}><a className="active" href="#home">Home</a><a href="#gallery">Gallery</a><a href="#categories">Categories</a><a href="#about">About</a><a href="#faqs">FAQs</a></nav>
      <a className="cartBtn" href="#gallery"><ShoppingCart size={16}/> Browse Prompts <ArrowRight size={16}/></a>
    </header>

    <section className="hero" id="home">
      <div className="heroContent">
        <span className="eyebrow"><Sparkles size={14}/> PREMIUM AI PROMPT GALLERY</span>
        <h1>Stunning AI Images<br/>with <em>Purposeful</em> Prompts</h1>
        <p>Explore a curated collection of visual ideas and carefully structured prompts for your favourite AI image tools.</p>
        <div className="benefits"><span><Zap/> Clear, usable<br/>instructions</span><span><Gem/> Curated<br/>visual concepts</span><span><ShieldCheck/> Prompt content<br/>protected</span></div>
        <div className="heroActions"><a className="primaryBtn" href="#gallery">Explore Gallery <ChevronRight/></a><a className="demoLink" href="#about"><span>✦</span> Discover GildedFrame</a></div>
      </div>
      <div className="heroVisual"><div className="heroImage"/><div className="heroGlow"/></div>
    </section>

    <section className="gallery" id="gallery">
      <div className="sectionTitle"><span/><div><h2>Our <em>Prompt</em> Gallery</h2><p>Explore the previews. Full prompt text remains protected.</p></div><span/></div>
      <div className="galleryTools">
        <div className="filters" id="categories">{categoryNames.map(name => <button key={name} onClick={() => setCategory(name)} className={category === name ? 'chosen' : ''}>{name}</button>)}</div>
        <label className="search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search images..."/></label>
      </div>
      {loading ? <p className="empty">Loading the latest collection…</p> :
        loadError ? <p className="empty">{loadError}</p> :
        filtered.length ? <div className="grid">{filtered.map(item =>
          <article className="imageCard" key={item.id} onClick={() => setSelected(item.id)} role="button" tabIndex={0} onKeyDown={event => { if (event.key === 'Enter') setSelected(item.id); }}>
            {item.preview_image_url ? <img src={item.preview_image_url} alt={item.title}/> : <div className="imagePlaceholder"><Gem size={38}/></div>}
            <span className="tag">{item.categories?.[0]?.name ?? 'Featured'}</span>
            <div className="locked"><LockKeyhole size={14}/> Full Prompt Protected</div>
            <div className="cardInfo"><div><h3>{item.title}</h3><p>{item.description ?? 'Curated AI image prompt'}</p></div><button onClick={event => { event.stopPropagation(); setSelected(item.id); }}>View<br/>Details <ArrowRight size={14}/></button></div>
          </article>
        )}</div> : <div className="emptyState"><Gem size={32}/><h3>{query ? 'No matching prompts yet' : 'The collection is being curated'}</h3><p>{query ? 'Try a different search or category.' : 'New image concepts and prompts will appear here as they are published.'}</p></div>}
    </section>

    <section className="trust"><div><ShieldCheck/><b>Protected Prompt Text</b><small>Not exposed in public catalogue</small></div><div><Zap/><b>Curated Collection</b><small>Quality-led publishing</small></div><div><span className="headset">◉</span><b>Creator Focused</b><small>Built for visual work</small></div><div><Gem/><b>Premium Quality</b><small>Made for creators</small></div><h2>Turn Your Ideas<br/>into <em>Stunning Visuals</em></h2></section>
    <footer id="about"><a className="brand" href="#home"><span className="brandmark">✦</span><span><b>GildedFrame <i>AI</i></b><small>Create. Inspire. Generate.</small></span></a><p>Premium visual concepts and AI image prompts.</p><span>© 2026 GildedFrame AI</span></footer>

    {active && <div className="modalBackdrop" onClick={() => setSelected(null)}><div className="modal" onClick={event => event.stopPropagation()}>
      <button className="close" onClick={() => setSelected(null)} aria-label="Close"><X/></button>
      {active.preview_image_url ? <img src={active.preview_image_url} alt={active.title}/> : <div className="imagePlaceholder"><Gem size={38}/></div>}
      <div className="modalText"><span className="eyebrow">{(active.categories?.[0]?.name ?? 'FEATURED').toUpperCase()} PROMPT</span><h2>{active.title}</h2><p>{active.description ?? 'A curated visual concept for AI image generation.'}</p><div className="lockedNote"><LockKeyhole size={16}/> The complete prompt is not included in public preview data.</div><button className="primaryBtn" disabled>Purchases opening soon <ArrowRight/></button></div>
    </div></div>}
  </main>;
}
