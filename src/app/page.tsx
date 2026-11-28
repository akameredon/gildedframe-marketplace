'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { ArrowRight, ChevronRight, Gem, LockKeyhole, Menu, Search, ShieldCheck, ShoppingBag, Sparkles, X, Zap, Crown, Play } from 'lucide-react';

type Prompt = {
  id: string; title: string; slug: string; description: string | null;
  preview_image_url: string | null; category_id: string | null; price_kobo: number;
  categories?: { name: string }[] | null;
};
type Category = { id: string; name: string; sort_order: number };

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const samples: Prompt[] = [
  { id:'sample-01', title:'Executive Portrait', slug:'executive-portrait', description:'Confident corporate presence · Editorial realism', preview_image_url:'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900&q=88', category_id:'business', price_kobo:0, categories:{name:'Business'} },
  { id:'sample-02', title:'Elegant Beauty', slug:'elegant-beauty', description:'Minimal luxury · Refined portrait photography', preview_image_url:'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=88', category_id:'portraits', price_kobo:0, categories:{name:'Portraits'} },
  { id:'sample-03', title:'Streetwear Vibe', slug:'streetwear-vibe', description:'Contemporary fashion · Cinematic city mood', preview_image_url:'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&q=88', category_id:'fashion', price_kobo:0, categories:{name:'Fashion'} },
  { id:'sample-04', title:'African Elegance', slug:'african-elegance', description:'Colourful heritage · Modern cultural expression', preview_image_url:'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=900&q=88', category_id:'traditional', price_kobo:0, categories:{name:'Traditional'} },
  { id:'sample-05', title:'Royal Style', slug:'royal-style', description:'Regal blue tailoring · Gold-accented details', preview_image_url:'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=88', category_id:'traditional', price_kobo:0, categories:{name:'Traditional'} },
  { id:'sample-06', title:'Modern Living', slug:'modern-living', description:'Warm minimal interiors · Premium styling', preview_image_url:'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&q=88', category_id:'lifestyle', price_kobo:0, categories:{name:'Lifestyle'} },
  { id:'sample-07', title:'Premium Headphones', slug:'premium-headphones', description:'Product photography · Studio reflections', preview_image_url:'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=88', category_id:'products', price_kobo:0, categories:{name:'Products'} },
  { id:'sample-08', title:'Fashion Forward', slug:'fashion-forward', description:'Bold styling · Contemporary editorial portrait', preview_image_url:'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=88', category_id:'fashion', price_kobo:0, categories:{name:'Fashion'} },
  { id:'sample-09', title:'Luxury Car', slug:'luxury-car', description:'Automotive campaign · Dramatic dusk lighting', preview_image_url:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=88', category_id:'lifestyle', price_kobo:0, categories:{name:'Lifestyle'} },
  { id:'sample-10', title:'Professional Look', slug:'professional-look', description:'Personal brand portrait · Modern executive style', preview_image_url:'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=900&q=88', category_id:'business', price_kobo:0, categories:{name:'Business'} },
];
const categoryFallback = ['Portraits','Fashion','Traditional','Lifestyle','Products','Business','Creative'];

export default function Home() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [items, setItems] = useState<Prompt[]>(samples);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    async function loadCatalog() {
      if (!supabase) { setLoadError('Catalogue connection is not configured.'); setLoading(false); return; }
      const [promptResult, categoryResult] = await Promise.all([
        supabase.from('prompts').select('id,title,slug,description,preview_image_url,category_id,price_kobo,categories(name)').eq('status','published').order('created_at',{ascending:false}),
        supabase.from('categories').select('id,name,sort_order').eq('is_active',true).order('sort_order',{ascending:true})
      ]);
      if (!alive) return;
      if (promptResult.error || categoryResult.error) {
        setLoadError('Live catalogue could not be reached. Showing the preview collection instead.');
      } else {
        const live = (promptResult.data ?? []) as Prompt[];
        if (live.length) setItems(live);
        setCategories(categoryResult.data ?? []);
      }
      setLoading(false);
    }
    loadCatalog();
    return () => { alive = false; };
  }, []);

  const categoryNames = ['All', ...(categories.length ? categories.map(c => c.name) : categoryFallback)];
  const filtered = useMemo(() => items.filter(item => {
    const itemCategory = item.categories?.[0]?.name ?? 'Featured';
    const matchesCategory = category === 'All' || itemCategory.toLowerCase().includes(category.toLowerCase()) || category.toLowerCase().includes(itemCategory.toLowerCase());
    const matchesSearch = item.title.toLowerCase().includes(query.toLowerCase()) || (item.description ?? '').toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesSearch;
  }), [items, category, query]);
  const active = items.find(item => item.id === selected);
  const toggleChoice = (id: string) => setChosen(current => current.includes(id) ? current.filter(x => x !== id) : current.length < 10 ? [...current,id] : current);
  const isSample = (id: string) => id.startsWith('sample-');

  return <main id="home">
    <header className="topbar">
      <a className="brand" href="#home"><span className="brandmark"><Crown size={24}/></span><span><b>GildedFrame <i>AI</i></b><small>Create · Inspire · Transform</small></span></a>
      <button className="mobileToggle" onClick={() => setMobile(!mobile)} aria-label="Toggle navigation">{mobile ? <X/> : <Menu/>}</button>
      <nav className={mobile ? 'nav open' : 'nav'}><a className="active" href="#home">Home</a><a href="#gallery">Gallery</a><a href="#categories">Categories</a><a href="#about">About</a><a href="#faqs">FAQs</a></nav>
      <a className="cartBtn" href="#gallery"><ShoppingBag size={16}/> Get Prompts {chosen.length ? '('+chosen.length+'/10)' : ''} <ArrowRight size={16}/></a>
    </header>

    <section className="hero">
      <div className="heroContent">
        <span className="eyebrow"><Sparkles size={14}/> PREMIUM AI PROMPT GALLERY</span>
        <h1>Stunning AI Images.<br/><em>Powerful Prompts.</em></h1>
        <p>Browse our curated collection of AI-generated image concepts and unlock the detailed prompts behind each visual.</p>
        <div className="benefits"><span><Zap/> Copy & Use<br/>Instantly</span><span><Gem/> Professional<br/>Quality</span><span><ShieldCheck/> Works with<br/>Major AI Tools</span></div>
        <div className="heroActions"><a className="primaryBtn" href="#gallery">Explore Gallery <ChevronRight/></a><a className="demoLink" href="#about"><Play size={15}/> How it works</a></div>
      </div>
      <div className="heroVisual"><div className="heroImage"/><div className="heroGlow"/></div>
    </section>

    <section className="gallery" id="gallery">
      <div className="sectionTitle"><span/><div><h2>Our <em>Prompt</em> Gallery</h2><p>Choose any 10 prompts for just ₦500</p></div><span/></div>
      <div className="galleryTools">
        <div className="filters" id="categories">{categoryNames.map(name => <button key={name} onClick={() => setCategory(name)} className={category === name ? 'chosen' : ''}>{name}</button>)}</div>
        <label className="search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search images..."/></label>
      </div>
      {loading && !items.length ? <p className="empty">Loading the collection…</p> :
        filtered.length ? <div className="grid">{filtered.map(item =>
          <article className="imageCard" key={item.id} onClick={() => setSelected(item.id)} role="button" tabIndex={0} onKeyDown={event => { if (event.key === 'Enter') setSelected(item.id); }}>
            {item.preview_image_url ? <img src={item.preview_image_url} alt={item.title} loading="lazy"/> : <div className="imagePlaceholder"><Gem size={38}/></div>}
            <span className="tag">{item.categories?.[0]?.name ?? 'Featured'}</span>
            <div className="locked"><LockKeyhole size={14}/> Prompt Preview</div>
            <div className="cardInfo"><div><h3>{item.title}</h3><p>{item.description ?? 'Curated AI image prompt'}</p></div><button onClick={event => { event.stopPropagation(); setSelected(item.id); }}>View Details <ArrowRight size={14}/></button></div>
          </article>
        )}</div> : <div className="emptyState"><Gem size={32}/><h3>No matching concepts</h3><p>Try another category or search term.</p></div>}
      {loadError && <p className="empty" style={{padding:'12px 0 0'}}>{loadError}</p>}
      <div className="bundleBar"><div><Crown/><span><b>Build your bundle</b><small>Select any 10 prompts from the collection</small></span></div><strong>₦500</strong><button disabled={chosen.length!==10} onClick={() => setSelected('bundle')}> {chosen.length}/10 selected · Continue <ArrowRight size={15}/></button></div>
    </section>

    <section className="trust" id="about"><div><ShieldCheck/><b>Secure Prompt Access</b><small>Private prompt content</small></div><div><Zap/><b>Curated Collection</b><small>Quality-led visual ideas</small></div><div><span className="headset">◉</span><b>Creator Focused</b><small>Made for visual work</small></div><div><Gem/><b>10 for ₦500</b><small>One simple bundle</small></div><h2>Turn Your Ideas<br/>into <em>Stunning Visuals</em></h2></section>
    <footer id="about"><a className="brand" href="#home"><span className="brandmark"><Crown size={22}/></span><span><b>GildedFrame <i>AI</i></b><small>Create · Inspire · Transform</small></span></a><p>Premium visual concepts and AI image prompts.</p><span>© 2026 GildedFrame AI</span></footer>

    {active && <div className="modalBackdrop" onClick={() => setSelected(null)}><div className="modal" onClick={event => event.stopPropagation()}>
      <button className="close" onClick={() => setSelected(null)} aria-label="Close"><X/></button>
      {active.preview_image_url ? <img src={active.preview_image_url} alt={active.title}/> : <div className="imagePlaceholder"><Gem size={38}/></div>}
      <div className="modalText"><span className="eyebrow">{(active.categories?.[0]?.name ?? 'FEATURED').toUpperCase()} PROMPT</span><h2>{active.title}</h2><p>{active.description ?? 'A curated visual concept for AI image generation.'}</p><div className="lockedNote"><LockKeyhole size={16}/> Full prompt text is protected until purchase.</div><button className="primaryBtn" onClick={() => toggleChoice(active.id)}>{chosen.includes(active.id) ? 'Remove from bundle' : 'Add to my 10 prompts'} <ArrowRight/></button><small className="modalFoot">{chosen.length} of 10 selected · Bundle price ₦500</small></div>
    </div></div>}
    {selected === 'bundle' && <div className="modalBackdrop" onClick={() => setSelected(null)}><div className="modalText bundleModal" onClick={event => event.stopPropagation()}><button className="close" onClick={() => setSelected(null)}><X/></button><span className="eyebrow">YOUR SELECTION</span><h2>10 prompts · ₦500</h2><p>Your selected concepts are ready for checkout integration. Payment is not enabled yet.</p><ul>{chosen.map(id => <li key={id}>{items.find(x=>x.id===id)?.title ?? id}</li>)}</ul><button className="primaryBtn" disabled>Checkout opening soon</button></div></div>}
  </main>;
}
