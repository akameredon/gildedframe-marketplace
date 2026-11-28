'use client';

import { useEffect, useState } from 'react';
import { createClient, type User } from '@supabase/supabase-js';
import { ArrowLeft, ImagePlus, LogOut, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
type Category = { id: string; name: string; slug: string; is_active: boolean; sort_order: number };
type Prompt = { id: string; title: string; slug: string; description: string | null; preview_image_url: string | null; category_id: string | null; status: string; price_kobo: number };
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [email, setEmail] = useState('macdonaldakadonye@gmail.com');
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [promptText, setPromptText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const promptWordCount = promptText.trim() ? promptText.trim().split(/\s+/).filter(Boolean).length : 0;
  const meetsPromptStandard = promptWordCount >= 5200 && !!image;
  const publishedCount = prompts.filter(p => p.status === 'published').length;
  const [previewUrl, setPreviewUrl] = useState('');
  useEffect(() => { if (!image) { setPreviewUrl(''); return; } const url = URL.createObjectURL(image); setPreviewUrl(url); return () => URL.revokeObjectURL(url); }, [image]);

  async function refresh() {
    const [c, p] = await Promise.all([
      supabase.from('categories').select('id,name,slug,is_active,sort_order').order('sort_order'),
      supabase.from('prompts').select('id,title,slug,description,preview_image_url,category_id,status,price_kobo').order('created_at', { ascending: false })
    ]);
    if (c.error || p.error) { setMessage(c.error?.message ?? p.error?.message ?? 'Could not load admin data.'); return; }
    setCategories(c.data ?? []); setPrompts(p.data ?? []);
    if (!categoryId && c.data?.[0]) setCategoryId(c.data[0].id);
  }

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      const current = data.session?.user ?? null;
      setUser(current);
      if (current) {
        const { data: isAdmin, error } = await supabase.rpc('is_gildedframe_admin');
        if (alive) {
          setAllowed(!error && isAdmin === true);
          if (!error && isAdmin === true) await refresh();
          else setMessage('This signed-in email is not authorised for GildedFrame administration.');
        }
      }
      if (alive) setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session) { setAllowed(false); setChecking(false); }
      else { setChecking(true); setTimeout(async () => {
        const { data: isAdmin } = await supabase.rpc('is_gildedframe_admin');
        setAllowed(isAdmin === true); if (isAdmin === true) await refresh();
        setChecking(false);
      }, 0); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function sendLink(event: React.FormEvent) {
    event.preventDefault(); setMessage('');
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin + '/admin' } });
    if (error) setMessage(error.message); else { setSent(true); setMessage('Secure sign-in link sent. Check your inbox and open the link on this device.'); }
  }

  async function savePrompt(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !categoryId || !image || promptWordCount < 5200) { setMessage('Every catalogue prompt requires a preview image and at least 5,200 words of complete prompt instructions.'); return; }
    setSaving(true); setMessage('');
    try {
      let imageUrl: string | null = null;
      if (image) {
        const safeName = image.name.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
        const path = 'catalogue/' + crypto.randomUUID() + '-' + safeName;
        const { error: uploadError } = await supabase.storage.from('gildedframe-previews').upload(path, image, { upsert: false, contentType: image.type });
        if (uploadError) throw uploadError;
        imageUrl = supabase.storage.from('gildedframe-previews').getPublicUrl(path).data.publicUrl;
      }
      const slug = slugify(title) + '-' + Math.random().toString(36).slice(2, 7);
      const { data: prompt, error: promptError } = await supabase.from('prompts').insert({
        title: title.trim(), slug, description: description.trim() || null,
        preview_image_url: imageUrl, category_id: categoryId, price_kobo: 0, status: 'draft'
      }).select('id').single();
      if (promptError) throw promptError;
      const { error: contentError } = await supabase.from('prompt_contents').insert({ prompt_id: prompt.id, prompt_text: promptText.trim() });
      if (contentError) throw contentError;
      setTitle(''); setDescription(''); setPromptText(''); setImage(null);
      setMessage('Draft saved securely. Publish it after reviewing the image and prompt.');
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this prompt.');
    } finally { setSaving(false); }
  }

  async function publishPrompt(id: string, status: string) {
    const { error } = await supabase.from('prompts').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) setMessage(error.message); else { setMessage(status === 'published' ? 'Prompt published to the public gallery.' : 'Prompt moved back to draft.'); await refresh(); }
  }
  async function deletePrompt(id: string) {
    if (!window.confirm('Delete this prompt and its private prompt text?')) return;
    const { error } = await supabase.from('prompts').delete().eq('id', id);
    if (error) setMessage(error.message); else { setMessage('Prompt deleted.'); await refresh(); }
  }
  async function addCategory(event: React.FormEvent) {
    event.preventDefault(); if (!newCategory.trim()) return;
    const { error } = await supabase.from('categories').insert({ name: newCategory.trim(), slug: slugify(newCategory), sort_order: categories.length + 1, is_active: true });
    if (error) setMessage(error.message); else { setNewCategory(''); setMessage('Category added.'); await refresh(); }
  }

  if (checking) return <main className="adminShell"><p>Checking secure access…</p></main>;
  if (!user || !allowed) return <main className="adminShell"><a className="adminBack" href="/"><ArrowLeft size={16}/> Back to storefront</a><section className="loginPanel"><div className="adminSeal"><ShieldCheck size={30}/></div><span className="eyebrow">OWNER ACCESS</span><h1>GildedFrame <em>Admin Studio</em></h1><p>Sign in with the authorised owner email. We’ll send a one-time secure link.</p><form onSubmit={sendLink}><label>Email address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required/><button className="adminGold" disabled={sent}>Send secure sign-in link <ArrowLeft size={16}/></button></form>{message && <p className="adminMessage">{message}</p>}</section></main>;

  return <main className="adminShell ownerAdmin"><header className="adminHeader"><a className="brand" href="/"><span className="brandmark">✦</span><span><b>GildedFrame <i>AI</i></b><small>Admin Studio</small></span></a><div><span>{user.email}</span><button className="adminOutline" onClick={() => supabase.auth.signOut()}><LogOut size={15}/> Sign out</button></div></header>
    <div className="adminWorkspace"><aside className="adminSideNav"><a href="#admin-home" className="sideBrand"><span>♛</span><b>GildedFrame AI</b><small>OWNER STUDIO</small></a><a href="#admin-home" className="sideActive">▦ <span>Dashboard</span></a><a href="#add-prompt">✦ <span>Add a Prompt</span></a><a href="#my-prompts">▤ <span>My Prompts</span></a><a href="#categories-admin">▦ <span>Categories</span></a><div className="sideBundle"><b>✧ Creator Bundle</b><strong>₦500</strong><small>Choose any 10 prompts</small></div><a href="#sign-out" onClick={event=>{event.preventDefault();supabase.auth.signOut();}}>↪ <span>Logout</span></a></aside><div className="adminMain" id="admin-home"><div className="adminStats"><article><span>▣</span><div><b>{prompts.length}</b><small>Total Prompts</small></div></article><article><span>✓</span><div><b>{publishedCount}</b><small>Published</small></div></article><article><span>▦</span><div><b>{categories.length}</b><small>Categories</small></div></article><article><span>₦</span><div><b>500</b><small>Bundle · 10 prompts</small></div></article></div>
    <div className="adminIntro"><span className="eyebrow">OWNER WORKSPACE</span><h1>Manage your <em>collection</em></h1><p>Create prompt listings, upload preview artwork, and control what appears in the public gallery. Customer offer: choose any 10 prompts for ₦500.</p></div>
    {message && <p className="adminMessage">{message}</p>}
    <div className="adminColumns"><section className="adminPanel adminCreatePanel" id="add-prompt"><div className="adminPanelTitle"><div><span className="adminIcon">✦</span><div><h2>Add a Prompt</h2><p>Create and manage your AI prompt collection</p></div></div><span className="bundlePill">10 prompts · ₦500</span></div><h2 className="srOnly"><Plus size={18}/> Add a prompt</h2><form onSubmit={savePrompt} className="adminForm"><label>Prompt title<input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Golden-hour editorial portrait" required/></label><label>Short description<textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Describe the visual result."/></label><label>Category<select value={categoryId} onChange={e => setCategoryId(e.target.value)} required>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Preview image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setImage(e.target.files?.[0] ?? null)} required/><small>JPG, PNG or WebP. Maximum 10 MB. Each prompt must have its own matching artwork.</small>{previewUrl && <img className="adminUploadPreview" src={previewUrl} alt="Selected preview artwork"/>}</label><label>Full prompt text <span className="wordCounter" style={{float:'right',color:promptWordCount >= 5200 ? '#70d6a0' : '#f2c35a'}}>{promptWordCount.toLocaleString()} / 5,200 words</span><textarea className="promptInput" value={promptText} onChange={e => setPromptText(e.target.value)} rows={16} placeholder="Write the complete image-generation brief. Include identity preservation, subject details, styling, composition, lighting, material accuracy, negative instructions and final quality checks." required/><small>Mandatory catalogue standard: minimum 5,200 meaningful words. Avoid filler and repeated paragraphs. Full prompt text is stored separately from public listing data.</small></label><button className="adminGold" disabled={saving || !meetsPromptStandard}><Save size={16}/>{saving ? 'Saving securely…' : !image ? 'Upload the matching image' : promptWordCount < 5200 ? `Add ${Math.max(0,5200-promptWordCount).toLocaleString()} more words` : 'Save as draft'}</button></form></section>
    <aside className="adminPanel" id="categories-admin"><h2>Categories</h2><form className="categoryForm" onSubmit={addCategory}><input value={newCategory} onChange={e => setNewCategory(e.target.value)} placeholder="New category name"/><button className="adminGold" aria-label="Add category"><Plus size={16}/></button></form><ul className="categoryList">{categories.map(c => <li key={c.id}>{c.name}<small>{c.is_active ? 'Active' : 'Hidden'}</small></li>)}</ul><div className="adminHint"><ImagePlus size={18}/> Preview images are stored in this project's own Supabase bucket. Paid prompt text is stored in a separate private table.</div></aside></div>
    <section className="adminPanel promptManager" id="my-prompts"><h2>Published and draft prompts <span>{prompts.length}</span></h2>{prompts.length === 0 ? <p>No prompts yet. Add the first one using the form.</p> : prompts.map(p => <div className="promptRow" key={p.id}>{p.preview_image_url && <img className="promptThumb" src={p.preview_image_url} alt=""/>}<div><b>{p.title}</b><small>{p.status} · Included in the 10-prompt bundle (₦500)</small></div><div className="promptActions">{p.status === 'published' ? <button className="adminOutline" onClick={() => publishPrompt(p.id, 'draft')}>Unpublish</button> : <button className="adminGold" onClick={() => publishPrompt(p.id, 'published')}>Publish</button>}<button className="deleteBtn" onClick={() => deletePrompt(p.id)} aria-label="Delete prompt"><Trash2 size={16}/></button></div></div>)}</section>
  </div></div></main>;
}
