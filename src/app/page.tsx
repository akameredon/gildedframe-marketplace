'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { ArrowRight, Check, ChevronDown, Gem, LockKeyhole, Menu, Search, ShieldCheck, ShoppingBag, Sparkles, X, Zap } from 'lucide-react';

type Prompt = {
  id: string; title: string; slug: string; description: string | null;
  preview_image_url: string | null; category_id: string | null; price_kobo: number;
  categories?: { name: string }[] | null;
};
type Category = { id: string; name: string; sort_order: number };

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const heroImage = 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1600&q=90&auto=format&fit=crop';
const fallbackImages = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=900&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=85&auto=format&fit=crop',
];

export default function Home() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [items, setItems] = useState<Prompt[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    async function loadCatalog() {
      if (!supabase) { setLoadError('The catalogue connection is not configured yet.'); setLoading(false); return; }
      const [promptResult, categoryResult] = await Promise.all([
        supabase.from('prompts').select('id,title,slug,description,preview_image_url,category_id,price_kobo,categories(name)').eq('status', 'published').order('created_at', { ascending: false }),
        supabase.from('categories').select('id,name,sort_order').eq('is_active', true).order('sort_order', { ascending: true })
      ]);
      if (!alive) return;
      if (promptResult.error || categoryResult.error) setLoadError('We could not load the gallery. Please try again shortly.');
      else { setItems((promptResult.data ?? []) as Prompt[]); setCategories((categoryResult.data ?? []) as Category[]); }
      setLoading(false);
    }
    loadCatalog();
    return () => { alive = false; };
  }, []);

  const categoryNames = ['All', ...categories.map(c => c.name)];
  const filtered = useMemo(() => items.filter(item => {
    const matchesCategory = category === 'All' || item.categories?.[0]?.name === category;
    const q = query.toLowerCase();
    const matchesSearch = item.title.toLowerCase().includes(q) || (item.description ?? '').toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  }), [items, category, query]);
  const active = items.find(item => item.id === selected);
  const toggleChosen = (id: string) => setChosen(old => old.includes(id) ? old.filter(x => x !== id) : old.length < 10 ? [...old, id] : old);
  const imageFor = (item: Prompt, index: number) => item.preview_image_url || fallbackImages[index % fallbackImages.length];

  return <main className="storefront">
    <header className="topbar">
      <a className="brand" href="#home"><span className="brandmark">♛</span><span><b>GildedFrame <i>AI</i></b><small>Create · Inspire · Transform</small></span></a>
      <button className="mobileToggle" onClick={() => setMobile(!mobile)} aria-label="Toggle navigation">{mobile ? <X/> : <Menu/>}</button>
      <nav className={mobile ? 'nav open' : 'nav'}><a className="active" href="#home" onClick={()=>setMobile(false)}>Home</a><a href="#gallery" onClick={()=>setMobile(false)}>Gallery</a><a href="#categories" onClick={()=>setMobile(false)}>Categories</a><a href="#how-it-works" onClick={()=>setMobile(false)}>How it works</a><a href="#faqs" onClick={()=>setMobile(false)}>FAQs</a></nav>
      <a className="cartBtn" href="#gallery"><ShoppingBag size={16}/> Choose prompts <ArrowRight size={16}/></a>
    </header>

    <section className="hero" id="home">
      <div className="heroContent">
        <span className="eyebrow"><Sparkles size={14}/> PREMIUM AI PROMPT COLLECTION</span>
        <h1>Stunning AI Images<br/>with <em>Purposeful Prompts</em></h1>
        <p>Explore a curated collection of detailed visual concepts, built to help you create striking images with the AI tools you already use.</p>
        <div className="benefits"><span><Zap/> Clear creative<br/>direction</span><span><Gem/> Carefully curated<br/>concepts</span><span><ShieldCheck/> Private prompt<br/>content</span></div>
        <div className="heroActions"><a className="primaryBtn" href="#gallery">Explore Gallery <ArrowRight size={17}/></a><a className="demoLink" href="#how-it-works"><span>▶</span> How it works</a></div>
      </div>
      <div className="heroVisual"><div className="heroImage" style={{backgroundImage:`linear-gradient(90deg,#020a19 0%,transparent 28%),url("${heroImage}")`}}/><div className="heroGlow"/></div>
      <div className="heroPrice"><span>THE CREATOR BUNDLE</span><b>10 prompts</b><strong>₦500</strong><small>Choose any ten from the collection</small></div>
    </section>

    <section className="gallery" id="gallery">
      <div className="sectionTitle"><span/><div><h2>Our <em>Prompt Gallery</em></h2><p>Choose the visual direction. Unlock the complete prompt.</p></div><span/></div>
      <div className="galleryTools">
        <div className="filters" id="categories">{categoryNames.map(name => <button key={name} onClick={() => setCategory(name)} className={category === name ? 'chosen' : ''}>{name}</button>)}</div>
        <label className="search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search the collection..."/></label>
      </div>
      {chosen.length > 0 && <div className="selectionBar"><div><b>{chosen.length} of 10 selected</b><small>Choose up to ten prompts for the ₦500 bundle</small></div><button onClick={()=>setChosen([])}>Clear selection</button><button className="bundleButton" disabled={chosen.length !== 10}>Continue · ₦500 <ArrowRight size={15}/></button></div>}
      {loading ? <p className="empty">Curating your gallery…</p> : loadError ? <p className="empty">{loadError}</p> :
        filtered.length ? <div className="grid">{filtered.map((item, index) =>
          <article className="imageCard" key={item.id} onClick={() => setSelected(item.id)} role="button" tabIndex={0} onKeyDown={event => { if (event.key === 'Enter') setSelected(item.id); }}>
            <img src={imageFor(item,index)} alt={item.title} loading="lazy"/>
            <span className="tag">{item.categories?.[0]?.name ?? 'Featured'}</span>
            <button className={chosen.includes(item.id) ? 'choosePrompt chosenPrompt' : 'choosePrompt'} onClick={event => {event.stopPropagation();toggleChosen(item.id);}} aria-label={chosen.includes(item.id) ? 'Remove from bundle' : 'Select for bundle'}>{chosen.includes(item.id) ? <Check size={15}/> : <span>+</span>} {chosen.includes(item.id) ? 'Selected' : 'Add to bundle'}</button>
            <div className="locked"><LockKeyhole size={13}/> Full prompt protected</div>
            <div className="cardInfo"><div><h3>{item.title}</h3><p>{item.description ?? 'A curated visual concept for AI image generation.'}</p></div><button onClick={event => {event.stopPropagation();setSelected(item.id);}}>View details <ArrowRight size={13}/></button></div>
          </article>
        )}</div> : <div className="emptyState"><Gem size={32}/><h3>{query ? 'No matching prompts yet' : 'The collection is being curated'}</h3><p>{query ? 'Try a different search or category.' : 'New visual concepts will appear here as they are published.'}</p></div>}
    </section>

    <section className="howSection" id="how-it-works"><div><span className="eyebrow">SIMPLE BY DESIGN</span><h2>Choose. Copy. <em>Create.</em></h2><p>Pick ten prompt concepts from the collection, complete your bundle purchase when checkout is enabled, and use the private prompts with your preferred image-generation tool.</p></div><div className="steps"><article><b>01</b><h3>Explore the gallery</h3><p>Browse portraits, fashion, business, products and creative concepts.</p></article><article><b>02</b><h3>Choose any ten</h3><p>Build a collection that matches the images you want to create.</p></article><article><b>03</b><h3>Copy and create</h3><p>Access the complete prompt text after a verified purchase.</p></article></div></section>
    <section className="trust"><div><ShieldCheck/><b>Private Prompt Text</b><small>Protected from public catalogue access</small></div><div><Zap/><b>Curated Concepts</b><small>Created for visual creators</small></div><div><span className="headset">◉</span><b>Tool Flexible</b><small>Adapt prompts to your workflow</small></div><div><Gem/><b>Creator Bundle</b><small>Ten prompts for ₦500</small></div><h2>Turn Your Ideas<br/>into <em>Signature Visuals</em></h2></section>
    <section className="faqSection" id="faqs"><h2>Frequently asked <em>questions</em></h2><details><summary>What do I get for ₦500? <ChevronDown size={16}/></summary><p>The planned bundle includes any ten prompts from the published collection. Checkout is not yet enabled.</p></details><details><summary>Do I receive the full prompt text? <ChevronDown size={16}/></summary><p>Full prompt text is designed to be revealed only after the payment provider confirms a successful purchase.</p></details><details><summary>Which AI image tools can I use? <ChevronDown size={16}/></summary><p>Prompts are written as adaptable creative briefs. Results and compatibility vary by image-generation tool.</p></details></section>
    <footer><a className="brand" href="#home"><span className="brandmark">♛</span><span><b>GildedFrame <i>AI</i></b><small>Create · Inspire · Transform</small></span></a><p>Premium visual concepts and AI image prompts.</p><span>© 2026 GildedFrame AI</span></footer>

    {active && <div className="modalBackdrop" onClick={() => setSelected(null)}><div className="modal" onClick={event => event.stopPropagation()}>
      <button className="close" onClick={() => setSelected(null)} aria-label="Close"><X/></button>
      <img src={imageFor(active,items.findIndex(x=>x.id===active.id))} alt={active.title}/>
      <div className="modalText"><span className="eyebrow">{(active.categories?.[0]?.name ?? 'FEATURED').toUpperCase()}</span><h2>{active.title}</h2><p>{active.description ?? 'A curated visual concept for AI image generation.'}</p><div className="lockedNote"><LockKeyhole size={16}/> Complete prompt text is protected and not included in the public preview.</div><button className="primaryBtn" onClick={()=>toggleChosen(active.id)}>{chosen.includes(active.id) ? 'Remove from bundle' : 'Add to 10-prompt bundle'} <ArrowRight size={16}/></button></div>
    </div></div>}
  </main>;
}
