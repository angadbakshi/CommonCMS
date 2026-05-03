import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, X, Check, LogOut, Package, BookOpen, Mail, Users, Settings, GripVertical } from 'lucide-react';
import { SETTINGS_DEFAULTS, SiteSettings, useSiteSettings } from '../context/SiteSettings';
import { SERIF_FONTS, SANS_FONTS } from '../components/ThemeProvider';

// ---- Types ----
interface Product {
  id: string;
  name: string;
  origin: string;
  category: string;
  featured: boolean;
  images: string[];
  videos: string[];
  description: string;
  finish: string;
  thickness: string;
  slabSize: string;
  applications: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoImage: string;
}

interface Blog {
  id: string;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  content: string;
  coverImage?: string;
}

interface Enquiry {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  projectInterest: string;
  message: string;
  submittedAt: string;
}

interface Subscriber {
  email: string;
  subscribedAt: string;
}

const BLANK_PRODUCT: Omit<Product, 'id'> = {
  name: '', origin: '', category: 'Marble', featured: false,
  images: [], videos: [], description: '', finish: '', thickness: '', slabSize: '', applications: '',
  seoTitle: '', seoDescription: '', seoKeywords: '', seoImage: '',
};

const BLANK_BLOG: Omit<Blog, 'id'> = {
  title: '', date: new Date().toISOString().split('T')[0], author: '',
  excerpt: '', content: '', coverImage: '',
};

// ---- API helpers ----
function authHeaders(token: string) {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

// ---- Sub-components ----
function LoginPage({ onLogin }: { onLogin: (token: string) => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      localStorage.setItem('cms_token', data.token);
      onLogin(data.token);
    } catch (err: any) {
      setError(err.message || 'Invalid password');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] border-[16px] border-white flex items-center justify-center">
      <div className="w-full max-w-sm px-8">
        <div className="mb-10 text-center">
          <div className="text-2xl font-serif italic tracking-tighter text-stone-900 mb-1">stone.</div>
          <p className="font-sans text-[9px] uppercase tracking-[0.4em] text-stone-400">CMS Admin</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border border-stone-200 bg-white px-4 py-3 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-400"
              placeholder="Enter admin password"
              required
            />
          </div>
          {error && <p className="font-sans text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full border border-stone-900 text-stone-900 py-3 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-all disabled:opacity-40"
          >
            {loading ? 'Signing In…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ---- Product Form ----
function ProductForm({
  initial, token, onSave, onCancel,
}: {
  initial?: Product;
  token: string;
  onSave: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Omit<Product, 'id'>>(initial ? { ...initial } : { ...BLANK_PRODUCT });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const s = useSiteSettings();
  const categoryOptions = [...s.categories, ...(s.categories.includes(form.category) || !form.category ? [] : [form.category])];
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  function addImage(url: string) {
    if (!url.trim()) return;
    setForm(f => ({ ...f, images: [...f.images, url.trim()] }));
  }

  function removeImage(idx: number) {
    setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  }

  function addVideo(url: string) {
    if (!url.trim()) return;
    setForm(f => ({ ...f, videos: [...(f.videos ?? []), url.trim()] }));
  }

  function removeVideo(idx: number) {
    setForm(f => ({ ...f, videos: (f.videos ?? []).filter((_, i) => i !== idx) }));
  }

  function handleDragStart(idx: number) {
    setDragIdx(idx);
  }

  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    setForm(f => {
      const imgs = [...f.images];
      const [moved] = imgs.splice(dragIdx, 1);
      imgs.splice(idx, 0, moved);
      return { ...f, images: imgs };
    });
    setDragIdx(idx);
  }

  function handleDragEnd() {
    setDragIdx(null);
  }

  function set(field: string, value: any) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    setError('');
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('image', file);
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Upload failed' }));
          throw new Error(err.error || 'Upload failed');
        }
        const { url } = await res.json();
        addImage(url);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleVideoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadingVideo(true);
    setError('');
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('video', file);
        const res = await fetch('/api/upload/video', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Upload failed' }));
          throw new Error(err.error || 'Upload failed');
        }
        const { url } = await res.json();
        addVideo(url);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (initial) {
        await apiFetch(`/api/products/${initial.id}`, {
          method: 'PUT',
          headers: authHeaders(token),
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch('/api/products', {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify(form),
        });
      }
      onSave();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = "w-full border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-400";
  const labelClass = "block font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-1.5";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Name *</label>
          <input type="text" value={form.name} onChange={e => set('name', e.target.value)} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass}>Origin (e.g. Marble / Italy)</label>
          <input type="text" value={form.origin} onChange={e => set('origin', e.target.value)} className={fieldClass} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-1.5">Category</label>
          <select
            value={form.category}
            onChange={e => set('category', e.target.value)}
            className="w-full border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-400"
          >
            {categoryOptions.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 cursor-pointer font-sans text-sm text-stone-600">
            <input type="checkbox" checked={form.featured} onChange={e => set('featured', e.target.checked)} className="w-4 h-4" />
            Featured (large card)
          </label>
        </div>
      </div>

      {/* Images */}
      <div>
        <label className={labelClass}>Images <span className="normal-case font-normal text-stone-300">(first = featured · drag to reorder)</span></label>

        {/* Draggable thumbnails */}
        {form.images.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {form.images.map((img, i) => (
              <div
                key={i}
                draggable
                onDragStart={() => handleDragStart(i)}
                onDragOver={e => handleDragOver(e, i)}
                onDragEnd={handleDragEnd}
                className={`relative group cursor-grab active:cursor-grabbing border-2 overflow-hidden transition-all ${
                  dragIdx === i ? 'opacity-40 scale-95' : 'opacity-100'
                } ${i === 0 ? 'border-stone-900' : 'border-stone-200'}`}
                style={{ width: 72, height: 72 }}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
                {i === 0 && (
                  <span className="absolute bottom-0 left-0 right-0 bg-stone-900/80 text-white text-[8px] font-bold uppercase tracking-wider text-center py-0.5">
                    Featured
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-0.5 right-0.5 bg-white/90 text-stone-600 hover:text-red-600 rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs leading-none"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Add via URL */}
        <div className="flex gap-2 mb-2">
          <input
            type="url"
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addImage(urlInput); setUrlInput(''); } }}
            placeholder="Paste image URL and press Enter or Add"
            className="flex-1 border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-400"
          />
          <button
            type="button"
            onClick={() => { addImage(urlInput); setUrlInput(''); }}
            className="border border-stone-300 px-3 py-2 font-sans text-[10px] font-bold uppercase tracking-widest text-stone-600 hover:border-stone-600 transition-colors"
          >
            Add
          </button>
        </div>

        {/* Add via file upload */}
        <label className={`flex items-center justify-center w-full border-2 border-dashed border-stone-200 bg-stone-50 px-4 py-4 cursor-pointer hover:border-stone-400 transition-colors ${
          uploading ? 'opacity-50 pointer-events-none' : ''
        }`}>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="sr-only" onChange={handleFileChange} />
          <span className="font-sans text-xs text-stone-400 text-center">
            {uploading ? 'Uploading…' : 'Click to upload image(s) — JPEG, PNG, WebP, max 10 MB each'}
          </span>
        </label>
      </div>

      {/* Videos */}
      <div>
        <label className={labelClass}>Videos <span className="normal-case font-normal text-stone-300">(MP4, MOV, WebM — max 200 MB)</span></label>

        {(form.videos ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {(form.videos ?? []).map((vid, i) => (
              <div key={i} className="relative group border border-stone-200 bg-stone-50 flex items-center gap-2 px-3 py-2 max-w-full">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-stone-400 shrink-0"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                <span className="font-sans text-xs text-stone-500 truncate max-w-[180px]">{vid.split('/').pop()}</span>
                <button
                  type="button"
                  onClick={() => removeVideo(i)}
                  className="text-stone-300 hover:text-red-500 transition-colors ml-1 text-sm leading-none"
                >×</button>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 mb-2">
          <input
            type="url"
            value={videoUrlInput}
            onChange={e => setVideoUrlInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addVideo(videoUrlInput); setVideoUrlInput(''); } }}
            placeholder="Paste video URL and press Enter or Add"
            className="flex-1 border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-400"
          />
          <button
            type="button"
            onClick={() => { addVideo(videoUrlInput); setVideoUrlInput(''); }}
            className="border border-stone-300 px-3 py-2 font-sans text-[10px] font-bold uppercase tracking-widest text-stone-600 hover:border-stone-600 transition-colors"
          >
            Add
          </button>
        </div>

        <label className={`flex items-center justify-center w-full border-2 border-dashed border-stone-200 bg-stone-50 px-4 py-4 cursor-pointer hover:border-stone-400 transition-colors ${uploadingVideo ? 'opacity-50 pointer-events-none' : ''}`}>
          <input type="file" accept="video/mp4,video/quicktime,video/webm,video/x-msvideo" multiple className="sr-only" onChange={handleVideoFileChange} />
          <span className="font-sans text-xs text-stone-400 text-center">
            {uploadingVideo ? 'Uploading…' : 'Click to upload video(s) — MP4, MOV, WebM, max 200 MB each'}
          </span>
        </label>
      </div>

      <div>
        <label className={labelClass}>Description</label>
        <textarea rows={4} value={form.description} onChange={e => set('description', e.target.value)} className={`${fieldClass} resize-y`} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Finish (e.g. Polished, Honed)</label>
          <input type="text" value={form.finish} onChange={e => set('finish', e.target.value)} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass}>Thickness (e.g. 20mm, 30mm)</label>
          <input type="text" value={form.thickness} onChange={e => set('thickness', e.target.value)} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass}>Slab Size (e.g. 280 x 160 cm)</label>
          <input type="text" value={form.slabSize} onChange={e => set('slabSize', e.target.value)} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass}>Applications</label>
          <input type="text" value={form.applications} onChange={e => set('applications', e.target.value)} className={fieldClass} />
        </div>
      </div>

      {/* SEO */}
      <div className="mt-6 pt-5 border-t border-stone-100">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-4">SEO (optional — overrides defaults)</p>
        <div className="space-y-3">
          <div>
            <label className={labelClass}>SEO Title <span className="normal-case tracking-normal font-normal opacity-60">(leave blank to use product name)</span></label>
            <input type="text" value={form.seoTitle} onChange={e => set('seoTitle', e.target.value)} className={fieldClass} placeholder={`${form.name || 'Product name'} | ${''}`} />
          </div>
          <div>
            <label className={labelClass}>Meta Description <span className="normal-case tracking-normal font-normal opacity-60">(leave blank to use product description)</span></label>
            <textarea rows={2} value={form.seoDescription} onChange={e => set('seoDescription', e.target.value)} className={`${fieldClass} resize-none`} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Keywords <span className="normal-case tracking-normal font-normal opacity-60">(comma-separated)</span></label>
              <input type="text" value={form.seoKeywords} onChange={e => set('seoKeywords', e.target.value)} className={fieldClass} placeholder="marble, italian stone, slab" />
            </div>
            <div>
              <label className={labelClass}>OG / Share Image URL <span className="normal-case tracking-normal font-normal opacity-60">(leave blank to use first product image)</span></label>
              <input type="text" value={form.seoImage} onChange={e => set('seoImage', e.target.value)} className={fieldClass} placeholder="https://…" />
            </div>
          </div>
        </div>
      </div>
      {error && <p className="font-sans text-xs text-red-500">{error}</p>}
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving || uploading || uploadingVideo} className="flex items-center gap-2 border border-stone-900 text-stone-900 px-6 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-all disabled:opacity-40">
          <Check size={14} />{saving ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} className="flex items-center gap-2 border border-stone-200 text-stone-500 px-6 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:border-stone-400 transition-all">
          <X size={14} />Cancel
        </button>
      </div>
    </form>
  );
}

// ---- Blog Form ----
function BlogForm({
  initial, token, onSave, onCancel,
}: {
  initial?: Blog;
  token: string;
  onSave: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Omit<Blog, 'id'>>(initial ? { ...initial } : { ...BLANK_BLOG });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [contentImgUploading, setContentImgUploading] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  function set(field: string, value: any) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function uploadImage(file: File, onUrl: (url: string) => void, setLoading: (v: boolean) => void) {
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Upload failed');
      const { url } = await res.json();
      onUrl(url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadImage(file, url => set('coverImage', url), setCoverUploading);
    e.target.value = '';
  }

  async function handleContentImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadImage(file, url => {
      const tag = `\n\n![Image caption](${url})\n\n`;
      const el = contentRef.current;
      if (el) {
        const start = el.selectionStart ?? form.content.length;
        const end = el.selectionEnd ?? form.content.length;
        const next = form.content.slice(0, start) + tag + form.content.slice(end);
        setForm(f => ({ ...f, content: next }));
        setTimeout(() => { el.focus(); el.setSelectionRange(start + tag.length, start + tag.length); }, 0);
      } else {
        setForm(f => ({ ...f, content: f.content + tag }));
      }
    }, setContentImgUploading);
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (initial) {
        await apiFetch(`/api/blogs/${initial.id}`, { method: 'PUT', headers: authHeaders(token), body: JSON.stringify(form) });
      } else {
        await apiFetch('/api/blogs', { method: 'POST', headers: authHeaders(token), body: JSON.stringify(form) });
      }
      onSave();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const fc = "w-full border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-400";
  const lc = "block font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-1.5";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className={lc}>Title *</label>
        <input value={form.title} onChange={e => set('title', e.target.value)} required className={fc} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={lc}>Date</label>
          <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className={fc} />
        </div>
        <div>
          <label className={lc}>Author</label>
          <input value={form.author} onChange={e => set('author', e.target.value)} className={fc} />
        </div>
      </div>
      <div>
        <label className={lc}>Excerpt (short summary)</label>
        <textarea rows={2} value={form.excerpt} onChange={e => set('excerpt', e.target.value)} className={`${fc} resize-y`} />
      </div>

      {/* Cover / Featured image */}
      <div>
        <label className={lc}>Featured Image <span className="normal-case font-normal text-stone-300">(shown as hero at top of article + on blog list)</span></label>
        <div className="flex items-start gap-3">
          <div className="flex-1 space-y-2">
            <input
              className={fc}
              placeholder="Paste image URL…"
              value={form.coverImage ?? ''}
              onChange={e => set('coverImage', e.target.value)}
            />
            <label className={`flex items-center gap-2 cursor-pointer border border-dashed border-stone-300 hover:border-stone-500 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 hover:text-stone-700 transition-colors ${coverUploading ? 'opacity-50 pointer-events-none' : ''}`}>
              {coverUploading ? 'Uploading…' : 'Upload Cover Image'}
              <input type="file" accept="image/*" className="hidden" disabled={coverUploading} onChange={handleCoverUpload} />
            </label>
          </div>
          {form.coverImage ? (
            <div className="relative shrink-0">
              <img src={form.coverImage} alt="Cover" className="h-20 w-32 object-cover border border-stone-200" />
              <button type="button" onClick={() => set('coverImage', '')} className="absolute -top-2 -right-2 w-5 h-5 bg-black text-white flex items-center justify-center hover:bg-red-600 transition-colors"><X size={10} /></button>
            </div>
          ) : (
            <div className="shrink-0 h-20 w-32 border border-dashed border-stone-200 flex items-center justify-center">
              <span className="font-sans text-[9px] text-stone-300 uppercase tracking-widest text-center">No image</span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div>
        <label className={lc}>
          Content <span className="normal-case font-normal text-stone-300">(blank line = new paragraph · use <code className="font-mono">![Caption](url)</code> on its own line to embed an image)</span>
        </label>
        <textarea
          ref={contentRef}
          rows={14}
          value={form.content}
          onChange={e => set('content', e.target.value)}
          className={`${fc} resize-y font-mono text-xs`}
        />
        {/* Insert image into content */}
        <label className={`mt-2 flex items-center gap-2 w-max cursor-pointer border border-dashed border-stone-300 hover:border-stone-500 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 hover:text-stone-700 transition-colors ${contentImgUploading ? 'opacity-50 pointer-events-none' : ''}`}>
          {contentImgUploading ? 'Uploading…' : '+ Insert Image into Content'}
          <input type="file" accept="image/*" className="hidden" disabled={contentImgUploading} onChange={handleContentImageUpload} />
        </label>
        <p className="mt-1 font-sans text-[9px] text-stone-300 leading-relaxed">
          Click inside the content area to position cursor, then click above to upload and insert an image at that position.
        </p>
      </div>

      {error && <p className="font-sans text-xs text-red-500">{error}</p>}
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving || coverUploading || contentImgUploading} className="flex items-center gap-2 border border-stone-900 text-stone-900 px-6 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-all disabled:opacity-40">
          <Check size={14} />{saving ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} className="flex items-center gap-2 border border-stone-200 text-stone-500 px-6 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:border-stone-400 transition-all">
          <X size={14} />Cancel
        </button>
      </div>
    </form>
  );
}

// ---- Main Admin Page ----
export default function AdminPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('cms_token'));
  const [tab, setTab] = useState<'products' | 'blogs' | 'enquiries' | 'subscribers' | 'settings'>('products');

  const [products, setProducts] = useState<Product[]>([]);
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);

  const [editingProduct, setEditingProduct] = useState<Product | 'new' | null>(null);
  const [editingBlog, setEditingBlog] = useState<Blog | 'new' | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(SETTINGS_DEFAULTS);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'product' | 'blog' | 'enquiry' | 'subscriber'; id: string } | null>(null);

  function logout() {
    localStorage.removeItem('cms_token');
    setToken(null);
  }

  function loadProducts() {
    fetch('/api/products').then(r => r.json()).then(setProducts).catch(() => {});
  }

  function loadBlogs() {
    fetch('/api/blogs').then(r => r.json()).then(setBlogs).catch(() => {});
  }

  function loadEnquiries(t: string) {
    fetch('/api/enquiries', { headers: { Authorization: `Bearer ${t}` } })
      .then(r => r.json()).then(setEnquiries).catch(() => {});
  }

  function loadSubscribers(t: string) {
    fetch('/api/subscribers', { headers: { Authorization: `Bearer ${t}` } })
      .then(r => r.json()).then(setSubscribers).catch(() => {});
  }

  function loadSettings() {
    fetch('/api/settings').then(r => r.json()).then(data => setSiteSettings(prev => ({ ...prev, ...data }))).catch(() => {});
  }

  async function saveSettings() {
    if (!token) return;
    setSettingsSaving(true);
    try {
      await apiFetch('/api/settings', {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(siteSettings),
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    } finally {
      setSettingsSaving(false);
    }
  }

  useEffect(() => {
    if (token) { loadProducts(); loadBlogs(); loadEnquiries(token); loadSubscribers(token); loadSettings(); }
  }, [token]);

  async function deleteItem(type: 'product' | 'blog' | 'enquiry' | 'subscriber', id: string) {
    if (!token) return;
    const urlMap = {
      product: `/api/products/${id}`,
      blog: `/api/blogs/${id}`,
      enquiry: `/api/enquiries/${id}`,
      subscriber: `/api/subscribers/${encodeURIComponent(id)}`,
    };
    await apiFetch(urlMap[type], { method: 'DELETE', headers: authHeaders(token) });
    if (type === 'product') loadProducts();
    else if (type === 'blog') loadBlogs();
    else if (type === 'enquiry') loadEnquiries(token);
    else loadSubscribers(token);
    setDeleteConfirm(null);
  }

  if (!token) return <LoginPage onLogin={setToken} />;

  return (
    <div className="min-h-screen bg-[#FAF9F6] border-[16px] border-white">
      {/* Header */}
      <header className="border-b border-stone-200 bg-[#FAF9F6] sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button onClick={() => navigate('/')} className="text-xl font-serif italic tracking-tighter text-stone-900">stone.</button>
            <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 hidden sm:block">CMS</span>
          </div>
          <button onClick={logout} className="flex items-center gap-2 font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 hover:text-black transition-colors">
            <LogOut size={14} />Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Tabs */}
        <div className="flex gap-8 border-b border-stone-200 mb-10 overflow-x-auto">
          {(['products', 'blogs', 'enquiries', 'subscribers', 'settings'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex items-center gap-2 pb-3 font-sans text-[10px] font-bold uppercase tracking-[0.3em] border-b-2 -mb-px transition-colors whitespace-nowrap ${tab === t ? 'border-black text-black' : 'border-transparent text-stone-400 hover:text-black'}`}
            >
              {t === 'products' ? <Package size={14} /> : t === 'blogs' ? <BookOpen size={14} /> : t === 'enquiries' ? <Mail size={14} /> : t === 'settings' ? <Settings size={14} /> : <Users size={14} />}
              {t}
              {t === 'enquiries' && enquiries.length > 0 && <span className="ml-1 bg-stone-900 text-white text-[8px] rounded-full px-1.5 py-0.5">{enquiries.length}</span>}
              {t === 'subscribers' && subscribers.length > 0 && <span className="ml-1 bg-stone-900 text-white text-[8px] rounded-full px-1.5 py-0.5">{subscribers.length}</span>}
            </button>
          ))}
        </div>

        {/* Products Tab */}
        {tab === 'products' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl italic text-stone-900">Products <span className="font-sans text-sm not-italic text-stone-400 ml-2">{products.length}</span></h2>
              <button
                onClick={() => setEditingProduct('new')}
                className="flex items-center gap-2 border border-stone-900 text-stone-900 px-5 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-all"
              >
                <Plus size={14} />Add Product
              </button>
            </div>

            {editingProduct && (
              <div className="border border-stone-200 bg-white p-6 mb-8">
                <h3 className="font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-6">
                  {editingProduct === 'new' ? 'New Product' : `Edit — ${(editingProduct as Product).name}`}
                </h3>
                <ProductForm
                  initial={editingProduct === 'new' ? undefined : editingProduct as Product}
                  token={token}
                  onSave={() => { setEditingProduct(null); loadProducts(); }}
                  onCancel={() => setEditingProduct(null)}
                />
              </div>
            )}

            <div className="space-y-2">
              {products.map(p => (
                <div key={p.id} className="flex items-center gap-4 border border-stone-200 bg-white px-5 py-4 group">
                  <img src={p.images?.[0] ?? ''} alt={p.name} className="w-12 h-12 object-cover flex-shrink-0 bg-stone-100" />
                  <div className="flex-1 min-w-0">
                    <div className="font-serif text-base italic text-stone-900 truncate">{p.name}</div>
                    <div className="font-sans text-[9px] text-stone-400 uppercase tracking-[0.2em]">{p.category} · {p.origin}</div>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditingProduct(p)} className="p-2 text-stone-400 hover:text-black transition-colors"><Pencil size={14} /></button>
                    <button onClick={() => setDeleteConfirm({ type: 'product', id: p.id })} className="p-2 text-stone-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Blogs Tab */}
        {tab === 'blogs' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl italic text-stone-900">Articles <span className="font-sans text-sm not-italic text-stone-400 ml-2">{blogs.length}</span></h2>
              <button
                onClick={() => setEditingBlog('new')}
                className="flex items-center gap-2 border border-stone-900 text-stone-900 px-5 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-all"
              >
                <Plus size={14} />New Article
              </button>
            </div>

            {editingBlog && (
              <div className="border border-stone-200 bg-white p-6 mb-8">
                <h3 className="font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-6">
                  {editingBlog === 'new' ? 'New Article' : `Edit — ${(editingBlog as Blog).title}`}
                </h3>
                <BlogForm
                  initial={editingBlog === 'new' ? undefined : editingBlog as Blog}
                  token={token}
                  onSave={() => { setEditingBlog(null); loadBlogs(); }}
                  onCancel={() => setEditingBlog(null)}
                />
              </div>
            )}

            <div className="space-y-2">
              {blogs.map(b => (
                <div key={b.id} className="flex items-start gap-4 border border-stone-200 bg-white px-5 py-4 group">
                  <div className="flex-1 min-w-0">
                    <div className="font-serif text-base italic text-stone-900">{b.title}</div>
                    <div className="font-sans text-[9px] text-stone-400 uppercase tracking-[0.2em] mt-0.5">
                      {new Date(b.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      {b.author && ` · ${b.author}`}
                    </div>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">
                    <button onClick={() => setEditingBlog(b)} className="p-2 text-stone-400 hover:text-black transition-colors"><Pencil size={14} /></button>
                    <button onClick={() => setDeleteConfirm({ type: 'blog', id: b.id })} className="p-2 text-stone-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Enquiries Tab */}
        {tab === 'enquiries' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl italic text-stone-900">Enquiries <span className="font-sans text-sm not-italic text-stone-400 ml-2">{enquiries.length}</span></h2>
            </div>
            <div className="space-y-2">
              {enquiries.length === 0 && (
                <p className="font-sans text-sm text-stone-400 py-8 text-center">No enquiries yet.</p>
              )}
              {[...enquiries].reverse().map(eq => (
                <div key={eq.id} className="border border-stone-200 bg-white px-5 py-4 group">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="font-serif text-base italic text-stone-900">{eq.firstName} {eq.lastName}</div>
                      <div className="font-sans text-[9px] text-stone-400 uppercase tracking-[0.2em] mt-0.5">
                        {eq.email}{eq.phone ? ` · ${eq.phone}` : ''} · {eq.projectInterest}
                      </div>
                      {eq.message && <p className="font-sans text-sm text-stone-500 mt-2 font-light">{eq.message}</p>}
                      <div className="font-sans text-[9px] text-stone-300 mt-2">
                        {new Date(eq.submittedAt).toLocaleString('en-GB')}
                      </div>
                    </div>
                    <button onClick={() => setDeleteConfirm({ type: 'enquiry', id: String(eq.id) })} className="p-2 text-stone-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 mt-0.5 flex-shrink-0">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Subscribers Tab */}
        {tab === 'subscribers' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl italic text-stone-900">Subscribers <span className="font-sans text-sm not-italic text-stone-400 ml-2">{subscribers.length}</span></h2>
            </div>
            <div className="space-y-2">
              {subscribers.length === 0 && (
                <p className="font-sans text-sm text-stone-400 py-8 text-center">No subscribers yet.</p>
              )}
              {[...subscribers].reverse().map(sub => (
                <div key={sub.email} className="flex items-center gap-4 border border-stone-200 bg-white px-5 py-4 group">
                  <div className="flex-1 min-w-0">
                    <div className="font-sans text-sm text-stone-700">{sub.email}</div>
                    <div className="font-sans text-[9px] text-stone-300 mt-0.5">
                      {new Date(sub.subscribedAt).toLocaleString('en-GB')}
                    </div>
                  </div>
                  <button onClick={() => setDeleteConfirm({ type: 'subscriber', id: sub.email })} className="p-2 text-stone-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Settings Tab */}
        {tab === 'settings' && (
          <SiteSettingsTab
            settings={siteSettings}
            onChange={setSiteSettings}
            onSave={saveSettings}
            saving={settingsSaving}
            saved={settingsSaved}
            token={token!}
          />
        )}
      </div>

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-stone-200 p-8 max-w-sm w-full">
            <h3 className="font-serif text-xl italic text-stone-900 mb-3">Delete this item?</h3>
            <p className="font-sans text-sm text-stone-500 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button
                onClick={() => deleteItem(deleteConfirm.type, deleteConfirm.id)}
                className="flex-1 border border-red-500 text-red-500 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-red-500 hover:text-white transition-all"
              >
                Delete
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 border border-stone-200 text-stone-500 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:border-stone-400 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Site Settings Tab ----
function SiteSettingsTab({
  settings,
  onChange,
  onSave,
  saving,
  saved,
  token,
}: {
  settings: SiteSettings;
  onChange: (s: SiteSettings) => void;
  onSave: () => void;
  saving: boolean;
  saved: boolean;
  token: string;
}) {
  const [logoUploading, setLogoUploading] = useState(false);
  const [faviconUploading, setFaviconUploading] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);
  const [textureUploading, setTextureUploading] = useState(false);

  const lc = 'font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-500 block mb-1.5';
  const ic = 'w-full border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-500';
  const tac = `${ic} resize-none`;

  function set(path: string, value: any) {
    const keys = path.split('.');
    onChange(setNested(settings, keys, value));
  }

  function setNested(obj: any, keys: string[], value: any): any {
    const [head, ...rest] = keys;
    if (rest.length === 0) return { ...obj, [head]: value };
    return { ...obj, [head]: setNested(obj[head] ?? {}, rest, value) };
  }

  async function uploadImage(field: string, file: File, setUploading: (v: boolean) => void) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
      if (!res.ok) throw new Error();
      const { url } = await res.json();
      set(field, url);
    } finally {
      setUploading(false);
    }
  }

  function SectionTitle({ title }: { title: string }) {
    return (
      <div className="flex items-center gap-4 mb-6 mt-10 first:mt-0">
        <span className="font-sans text-[9px] font-bold uppercase tracking-[0.4em] text-stone-900">{title}</span>
        <div className="flex-1 h-px bg-stone-200" />
      </div>
    );
  }

  function updateStat(i: number, key: 'label' | 'value', val: string) {
    const stats = [...settings.texture.stats];
    stats[i] = { ...stats[i], [key]: val };
    set('texture.stats', stats);
  }

  function updateSocial(i: number, key: string, val: string) {
    const socials = [...settings.footer.socials];
    socials[i] = { ...socials[i], [key]: val };
    set('footer.socials', socials);
  }

  function addSocial() {
    set('footer.socials', [...settings.footer.socials, { icon: 'globe', href: '', label: 'New Link' }]);
  }

  function removeSocial(i: number) {
    set('footer.socials', settings.footer.socials.filter((_, idx) => idx !== i));
  }

  function addCategory() {
    set('categories', [...settings.categories, 'New Category']);
  }

  function updateCategory(i: number, val: string) {
    const cats = [...settings.categories];
    cats[i] = val;
    set('categories', cats);
  }

  function removeCategory(i: number) {
    set('categories', settings.categories.filter((_, idx) => idx !== i));
  }

  function updateColumnLink(colIdx: number, linkIdx: number, key: 'label' | 'href', val: string) {
    const cols = settings.footer.columns.map((col, ci) => {
      if (ci !== colIdx) return col;
      const links = col.links.map((lnk, li) => li === linkIdx ? { ...lnk, [key]: val } : lnk);
      return { ...col, links };
    });
    set('footer.columns', cols);
  }

  function addColumnLink(colIdx: number) {
    const cols = settings.footer.columns.map((col, ci) =>
      ci === colIdx ? { ...col, links: [...col.links, { label: 'New Link', href: '#' }] } : col
    );
    set('footer.columns', cols);
  }

  function removeColumnLink(colIdx: number, linkIdx: number) {
    const cols = settings.footer.columns.map((col, ci) =>
      ci === colIdx ? { ...col, links: col.links.filter((_, li) => li !== linkIdx) } : col
    );
    set('footer.columns', cols);
  }

  return (
    <div className="max-w-3xl">
      {/* Save bar */}
      <div className="flex items-center justify-between mb-8">
        <h2 className="font-serif text-2xl italic text-stone-900">Site Settings</h2>
        <button
          onClick={onSave}
          disabled={saving}
          className="flex items-center gap-2 border border-stone-900 text-stone-900 px-6 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-all disabled:opacity-40"
        >
          {saved ? <><Check size={13} /> Saved</> : saving ? 'Saving…' : 'Save All Changes'}
        </button>
      </div>

      {/* Brand */}
      <SectionTitle title="Brand & Logo" />
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className={lc}>Brand Name</label>
          <input className={ic} value={settings.brand.name} onChange={e => set('brand.name', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Tagline (under logo)</label>
          <input className={ic} value={settings.brand.tagline} onChange={e => set('brand.tagline', e.target.value)} />
        </div>
      </div>
      {/* Logo upload */}
      <div className="mb-4">
        <label className={lc}>Logo Image (optional — replaces brand name text in navbar)</label>
        <div className="flex items-start gap-4">
          <div className="flex-1 space-y-2">
            <input
              className={ic}
              placeholder="Paste image URL or upload below…"
              value={settings.brand.logoUrl ?? ''}
              onChange={e => set('brand.logoUrl', e.target.value)}
            />
            <label className="flex items-center gap-2 cursor-pointer border border-dashed border-stone-300 hover:border-stone-500 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 hover:text-stone-700 transition-colors">
              {logoUploading ? 'Uploading…' : 'Upload Logo File'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={logoUploading}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage('brand.logoUrl', file, setLogoUploading);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          {settings.brand.logoUrl ? (
            <div className="relative flex-shrink-0">
              <img src={settings.brand.logoUrl} alt="Logo preview" className="h-16 w-auto object-contain border border-stone-200 bg-white p-2" />
              <button
                onClick={() => set('brand.logoUrl', '')}
                className="absolute -top-2 -right-2 w-5 h-5 bg-black text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                title="Remove logo"
              >
                <X size={10} />
              </button>
            </div>
          ) : (
            <div className="flex-shrink-0 h-16 w-24 border border-dashed border-stone-200 flex items-center justify-center">
              <span className="font-sans text-[9px] text-stone-300 uppercase tracking-widest">No logo</span>
            </div>
          )}
        </div>
      </div>

      {/* Favicon upload */}
      <div className="mb-4">
        <label className={lc}>Favicon (browser tab icon)</label>
        <div className="flex items-start gap-4">
          <div className="flex-1 space-y-2">
            <input
              className={ic}
              placeholder="Paste image URL or upload below…"
              value={settings.brand.faviconUrl ?? ''}
              onChange={e => set('brand.faviconUrl', e.target.value)}
            />
            <label className="flex items-center gap-2 cursor-pointer border border-dashed border-stone-300 hover:border-stone-500 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 hover:text-stone-700 transition-colors">
              {faviconUploading ? 'Uploading…' : 'Upload Favicon File'}
              <input
                type="file"
                accept="image/x-icon,image/png,image/svg+xml,image/webp,image/jpeg"
                className="hidden"
                disabled={faviconUploading}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage('brand.faviconUrl', file, setFaviconUploading);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          {settings.brand.faviconUrl ? (
            <div className="relative flex-shrink-0">
              <img src={settings.brand.faviconUrl} alt="Favicon preview" className="h-10 w-10 object-contain border border-stone-200 bg-white p-1" />
              <button
                onClick={() => set('brand.faviconUrl', '')}
                className="absolute -top-2 -right-2 w-5 h-5 bg-black text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                title="Remove favicon"
              >
                <X size={10} />
              </button>
            </div>
          ) : (
            <div className="flex-shrink-0 h-10 w-10 border border-dashed border-stone-200 flex items-center justify-center">
              <span className="font-sans text-[9px] text-stone-300 uppercase tracking-widest text-center">ico</span>
            </div>
          )}
        </div>
      </div>

      {/* Navbar */}
      <SectionTitle title="Navbar" />
      <div>
        <label className={lc}>CTA Button Label</label>
        <input className={ic} value={settings.navbar.ctaLabel} onChange={e => set('navbar.ctaLabel', e.target.value)} />
      </div>

      {/* Product Categories */}
      <SectionTitle title="Product Categories" />
      <p className="font-sans text-xs text-stone-400 mb-4">These are the available categories when adding/editing products, and the filter tabs shown in the Collection.</p>
      <div className="space-y-2 mb-3">
        {settings.categories.map((cat, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className={`${ic} flex-1`}
              value={cat}
              onChange={e => updateCategory(i, e.target.value)}
            />
            <button
              type="button"
              onClick={() => removeCategory(i)}
              className="w-8 h-8 flex items-center justify-center text-stone-300 hover:text-red-500 border border-stone-200 hover:border-red-300 transition-colors shrink-0"
              title="Remove category"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={addCategory}
        className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-500 hover:text-stone-900 border border-dashed border-stone-300 hover:border-stone-500 px-4 py-2 transition-colors"
      >
        <Plus size={12} /> Add Category
      </button>

      {/* Hero */}
      <SectionTitle title="Hero Section" />
      <div className="space-y-4">
        <div>
          <label className={lc}>Headline (use new line for line break)</label>
          <textarea rows={2} className={tac} value={settings.hero.headline} onChange={e => set('hero.headline', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Subtext (use new line for line break)</label>
          <textarea rows={3} className={tac} value={settings.hero.subtext} onChange={e => set('hero.subtext', e.target.value)} />
        </div>
        <div>
          <label className={lc}>CTA Button Label</label>
          <input className={ic} value={settings.hero.ctaLabel} onChange={e => set('hero.ctaLabel', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Hero Image</label>
          <div className="flex gap-2 mb-2">
            <input className={ic + ' flex-1'} value={settings.hero.imageUrl} onChange={e => set('hero.imageUrl', e.target.value)} placeholder="Image URL" />
          </div>
          <label className={`flex items-center justify-center border-2 border-dashed border-stone-200 bg-stone-50 px-4 py-3 cursor-pointer hover:border-stone-400 transition-colors ${heroUploading ? 'opacity-50 pointer-events-none' : ''}`}>
            <input type="file" accept="image/*" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (f) uploadImage('hero.imageUrl', f, setHeroUploading); e.target.value = ''; }} />
            <span className="font-sans text-xs text-stone-400">{heroUploading ? 'Uploading…' : 'Or upload an image'}</span>
          </label>
          {settings.hero.imageUrl && <img src={settings.hero.imageUrl} alt="" className="mt-2 h-24 w-full object-cover border border-stone-200" />}
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className={lc}>Origin Label</label>
            <input className={ic} value={settings.hero.originLabel} onChange={e => set('hero.originLabel', e.target.value)} />
          </div>
          <div>
            <label className={lc}>Origin Name</label>
            <input className={ic} value={settings.hero.originName} onChange={e => set('hero.originName', e.target.value)} />
          </div>
          <div>
            <label className={lc}>Coordinates</label>
            <input className={ic} value={settings.hero.originCoords} onChange={e => set('hero.originCoords', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Texture / Mid Section */}
      <SectionTitle title="Mid-Page Section (Dark)" />
      <div className="space-y-4">
        <div>
          <label className={lc}>Badge Text</label>
          <input className={ic} value={settings.texture.badge} onChange={e => set('texture.badge', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Headline</label>
          <textarea rows={2} className={tac} value={settings.texture.headline} onChange={e => set('texture.headline', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Body Text</label>
          <textarea rows={3} className={tac} value={settings.texture.body} onChange={e => set('texture.body', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Background Image</label>
          <div className="flex gap-2 mb-2">
            <input className={ic + ' flex-1'} value={settings.texture.imageUrl} onChange={e => set('texture.imageUrl', e.target.value)} placeholder="Image URL" />
          </div>
          <label className={`flex items-center justify-center border-2 border-dashed border-stone-200 bg-stone-50 px-4 py-3 cursor-pointer hover:border-stone-400 transition-colors ${textureUploading ? 'opacity-50 pointer-events-none' : ''}`}>
            <input type="file" accept="image/*" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (f) uploadImage('texture.imageUrl', f, setTextureUploading); e.target.value = ''; }} />
            <span className="font-sans text-xs text-stone-400">{textureUploading ? 'Uploading…' : 'Or upload an image'}</span>
          </label>
        </div>
        <div>
          <label className={lc}>Stats (3 items)</label>
          <div className="space-y-2">
            {settings.texture.stats.map((stat, i) => (
              <div key={i} className="flex gap-2">
                <input className="border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-500 w-24 shrink-0" value={stat.value} onChange={e => updateStat(i, 'value', e.target.value)} placeholder="40+" />
                <input className="border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-500 flex-1 min-w-0" value={stat.label} onChange={e => updateStat(i, 'label', e.target.value)} placeholder="Label" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contact */}
      <SectionTitle title="Contact Section" />
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lc}>Badge</label>
            <input className={ic} value={settings.contact.badge} onChange={e => set('contact.badge', e.target.value)} />
          </div>
          <div>
            <label className={lc}>Address</label>
            <input className={ic} value={settings.contact.address} onChange={e => set('contact.address', e.target.value)} />
          </div>
        </div>
        <div>
          <label className={lc}>Headline</label>
          <textarea rows={2} className={tac} value={settings.contact.headline} onChange={e => set('contact.headline', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Body Text</label>
          <textarea rows={3} className={tac} value={settings.contact.body} onChange={e => set('contact.body', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lc}>Phone</label>
            <input className={ic} value={settings.contact.phone} onChange={e => set('contact.phone', e.target.value)} />
          </div>
          <div>
            <label className={lc}>Email</label>
            <input className={ic} type="email" value={settings.contact.email} onChange={e => set('contact.email', e.target.value)} />
          </div>
        </div>
        <div>
          <label className={lc}>Google Maps Embed URL <span className="text-stone-400 normal-case">(Google Maps → Share → Embed a map → copy src URL)</span></label>
          <input className={ic} value={settings.contact.mapsEmbedUrl ?? ''} onChange={e => set('contact.mapsEmbedUrl', e.target.value)} placeholder="https://www.google.com/maps/embed?pb=..." />
        </div>
      </div>

      {/* Newsletter */}
      <SectionTitle title="Newsletter Section" />
      <div className="space-y-4">
        <div>
          <label className={lc}>Headline</label>
          <input className={ic} value={settings.newsletter.headline} onChange={e => set('newsletter.headline', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Subtext</label>
          <textarea rows={2} className={tac} value={settings.newsletter.body} onChange={e => set('newsletter.body', e.target.value)} />
        </div>
      </div>

      {/* Footer */}
      <SectionTitle title="Footer" />
      <div className="space-y-4">
        <div>
          <label className={lc}>Tagline</label>
          <textarea rows={2} className={tac} value={settings.footer.tagline} onChange={e => set('footer.tagline', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Copyright Line</label>
          <input className={ic} value={settings.footer.copyright} onChange={e => set('footer.copyright', e.target.value)} />
        </div>
        <div>
          <label className={lc}>Office Locations (comma-separated)</label>
          <input
            className={ic}
            value={settings.footer.offices.join(', ')}
            onChange={e => set('footer.offices', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
          />
        </div>
      </div>

      {/* Social Links */}
      <SectionTitle title="Social Links" />
      <div className="space-y-3">
        {settings.footer.socials.map((social, i) => (
          <div key={i} className="flex gap-2 items-center">
            <select
              className="border border-stone-200 bg-white px-2 py-2 font-sans text-xs text-stone-700 focus:outline-none focus:border-stone-500 w-28"
              value={social.icon}
              onChange={e => updateSocial(i, 'icon', e.target.value)}
            >
              {['globe', 'instagram', 'mail', 'linkedin', 'share', 'message'].map(ic => (
                <option key={ic} value={ic}>{ic}</option>
              ))}
            </select>
            <input className="border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-500 w-32 shrink-0" placeholder="Label" value={social.label} onChange={e => updateSocial(i, 'label', e.target.value)} />
            <input className="border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-stone-800 focus:outline-none focus:border-stone-500 flex-1 min-w-0" placeholder="https://…" value={social.href} onChange={e => updateSocial(i, 'href', e.target.value)} />
            <button type="button" onClick={() => removeSocial(i)} className="text-stone-300 hover:text-red-500 transition-colors text-lg leading-none px-1">×</button>
          </div>
        ))}
        <button type="button" onClick={addSocial} className="flex items-center gap-1 font-sans text-[10px] font-bold uppercase tracking-widest text-stone-400 hover:text-black transition-colors">
          <Plus size={12} /> Add Social Link
        </button>
      </div>

      {/* Footer Columns */}
      <SectionTitle title="Footer Navigation Columns" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {settings.footer.columns.map((col, ci) => (
          <div key={ci} className="border border-stone-200 bg-white p-4">
            <input
              className="w-full border-b border-stone-200 pb-1 mb-3 font-sans text-[10px] font-bold uppercase tracking-widest text-stone-700 focus:outline-none bg-transparent"
              value={col.title}
              onChange={e => {
                const cols = settings.footer.columns.map((c, i) => i === ci ? { ...c, title: e.target.value } : c);
                set('footer.columns', cols);
              }}
            />
            <div className="space-y-2">
              {col.links.map((lnk, li) => (
                <div key={li} className="flex gap-1 items-center">
                  <div className="flex-1 space-y-1">
                    <input className="w-full border border-stone-100 px-2 py-1 font-sans text-xs text-stone-700 focus:outline-none focus:border-stone-400" placeholder="Label" value={lnk.label} onChange={e => updateColumnLink(ci, li, 'label', e.target.value)} />
                    <input className="w-full border border-stone-100 px-2 py-1 font-sans text-[10px] text-stone-400 focus:outline-none focus:border-stone-400" placeholder="href" value={lnk.href} onChange={e => updateColumnLink(ci, li, 'href', e.target.value)} />
                  </div>
                  <button type="button" onClick={() => removeColumnLink(ci, li)} className="text-stone-200 hover:text-red-400 transition-colors leading-none px-1">×</button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => addColumnLink(ci)} className="mt-2 font-sans text-[9px] uppercase tracking-widest text-stone-400 hover:text-black transition-colors flex items-center gap-1">
              <Plus size={10} /> Add
            </button>
          </div>
        ))}
      </div>

      {/* WhatsApp */}
      <SectionTitle title="WhatsApp Floater" />
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={lc}>WhatsApp Number (digits only)</label>
          <input className={ic} value={settings.whatsapp.number} onChange={e => set('whatsapp.number', e.target.value)} placeholder="919876543210" />
        </div>
        <div>
          <label className={lc}>Pre-filled Message</label>
          <textarea rows={2} className={tac} value={settings.whatsapp.message} onChange={e => set('whatsapp.message', e.target.value)} />
        </div>
      </div>

      {/* Google Analytics */}
      <SectionTitle title="Google Analytics" />
      <div>
        <label className={lc}>GA4 Measurement ID</label>
        <input
          className={ic}
          value={settings.analytics?.googleAnalyticsId ?? ''}
          onChange={e => set('analytics.googleAnalyticsId', e.target.value)}
          placeholder="G-XXXXXXXXXX"
        />
        <p className="font-sans text-[10px] text-stone-400 mt-2">
          Enter your Google Analytics 4 Measurement ID (found in GA → Admin → Data Streams). Leave empty to disable tracking.
        </p>
      </div>

      {/* SEO */}
      <SectionTitle title="SEO & Meta Tags" />
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lc}>Site Name</label>
            <input
              className={ic}
              value={settings.seo?.siteName ?? ''}
              onChange={e => set('seo.siteName', e.target.value)}
              placeholder="stone."
            />
          </div>
          <div>
            <label className={lc}>Default OG / Share Image URL</label>
            <input
              className={ic}
              value={settings.seo?.defaultOgImage ?? ''}
              onChange={e => set('seo.defaultOgImage', e.target.value)}
              placeholder="https://…"
            />
          </div>
        </div>
        <div>
          <label className={lc}>Default Page Title (fallback for all pages)</label>
          <input
            className={ic}
            value={settings.seo?.defaultTitle ?? ''}
            onChange={e => set('seo.defaultTitle', e.target.value)}
            placeholder="stone. | Archival Quality Natural Stone"
          />
        </div>
        <div>
          <label className={lc}>Default Meta Description (fallback for all pages)</label>
          <textarea
            rows={2}
            className={tac}
            value={settings.seo?.defaultDescription ?? ''}
            onChange={e => set('seo.defaultDescription', e.target.value)}
          />
        </div>
        <p className="font-sans text-[10px] text-stone-400 -mt-2">
          Product pages use the product name + description automatically. Blog posts use the post title + excerpt. Use overrides below for static pages.
        </p>

        <div className="border border-stone-100 rounded p-4 space-y-4 bg-stone-50">
          <span className="font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-500">Home Page Override</span>
          <div>
            <label className={lc}>Title (leave blank to use default)</label>
            <input
              className={ic}
              value={settings.seo?.pages?.home?.title ?? ''}
              onChange={e => set('seo.pages.home.title', e.target.value)}
            />
          </div>
          <div>
            <label className={lc}>Description (leave blank to use default)</label>
            <textarea
              rows={2}
              className={tac}
              value={settings.seo?.pages?.home?.description ?? ''}
              onChange={e => set('seo.pages.home.description', e.target.value)}
            />
          </div>
        </div>

        <div className="border border-stone-100 rounded p-4 space-y-4 bg-stone-50">
          <span className="font-sans text-[9px] font-bold uppercase tracking-[0.3em] text-stone-500">Journal / Blog Page Override</span>
          <div>
            <label className={lc}>Title (leave blank to use default)</label>
            <input
              className={ic}
              value={settings.seo?.pages?.blog?.title ?? ''}
              onChange={e => set('seo.pages.blog.title', e.target.value)}
            />
          </div>
          <div>
            <label className={lc}>Description (leave blank to use default)</label>
            <textarea
              rows={2}
              className={tac}
              value={settings.seo?.pages?.blog?.description ?? ''}
              onChange={e => set('seo.pages.blog.description', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* AEO / AI Discoverability */}
      <SectionTitle title="AEO / AI Discoverability" />
      <p className="text-[10px] font-sans text-stone-400 uppercase tracking-[0.3em] mb-6">
        These settings power <strong className="text-stone-600">/llms.txt</strong>, <strong className="text-stone-600">/sitemap.xml</strong>, and JSON-LD structured data — making your site readable by AI search engines (ChatGPT, Perplexity, Google Gemini, etc.).
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className={lc}>Site URL <span className="text-stone-400">(e.g. https://yoursite.com)</span></label>
          <input className={ic} value={settings.aeo?.siteUrl ?? ''} onChange={e => set('aeo.siteUrl', e.target.value)} placeholder="https://yoursite.com" />
        </div>
        <div>
          <label className={lc}>Organization Type</label>
          <select className={ic} value={settings.aeo?.organizationType ?? 'LocalBusiness'} onChange={e => set('aeo.organizationType', e.target.value)}>
            <option value="LocalBusiness">LocalBusiness</option>
            <option value="Organization">Organization</option>
            <option value="Store">Store</option>
            <option value="HomeAndConstructionBusiness">HomeAndConstructionBusiness</option>
            <option value="ProfessionalService">ProfessionalService</option>
          </select>
        </div>
        <div>
          <label className={lc}>Founding Year</label>
          <input className={ic} value={settings.aeo?.foundingYear ?? ''} onChange={e => set('aeo.foundingYear', e.target.value)} placeholder="1984" />
        </div>
        <div>
          <label className={lc}>Price Range</label>
          <input className={ic} value={settings.aeo?.priceRange ?? ''} onChange={e => set('aeo.priceRange', e.target.value)} placeholder="$$$" />
        </div>
      </div>
      <div className="mb-4">
        <label className={lc}>AI Summary <span className="text-stone-400">(What should AI models say about your business?)</span></label>
        <textarea rows={3} className={tac} value={settings.aeo?.organizationDescription ?? ''} onChange={e => set('aeo.organizationDescription', e.target.value)} placeholder="We are a premium archival stone supplier specialising in rare marble, granite and quartzite slabs for luxury architectural projects worldwide." />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className={lc}>Street Address</label>
          <input className={ic} value={settings.aeo?.addressStreet ?? ''} onChange={e => set('aeo.addressStreet', e.target.value)} placeholder="124 Archival Way" />
        </div>
        <div>
          <label className={lc}>City</label>
          <input className={ic} value={settings.aeo?.addressCity ?? ''} onChange={e => set('aeo.addressCity', e.target.value)} placeholder="London" />
        </div>
        <div>
          <label className={lc}>Region / State</label>
          <input className={ic} value={settings.aeo?.addressRegion ?? ''} onChange={e => set('aeo.addressRegion', e.target.value)} placeholder="England" />
        </div>
        <div>
          <label className={lc}>Country Code</label>
          <input className={ic} value={settings.aeo?.addressCountry ?? ''} onChange={e => set('aeo.addressCountry', e.target.value)} placeholder="GB" />
        </div>
        <div>
          <label className={lc}>Latitude</label>
          <input className={ic} value={settings.aeo?.latitude ?? ''} onChange={e => set('aeo.latitude', e.target.value)} placeholder="51.5074" />
        </div>
        <div>
          <label className={lc}>Longitude</label>
          <input className={ic} value={settings.aeo?.longitude ?? ''} onChange={e => set('aeo.longitude', e.target.value)} placeholder="-0.1278" />
        </div>
      </div>
      <div className="bg-stone-50 border border-stone-200 rounded p-4 text-[10px] font-sans text-stone-500 leading-relaxed mb-6">
        <strong className="text-stone-700 uppercase tracking-[0.2em]">Auto-generated endpoints:</strong><br />
        <span className="text-stone-400">After saving, these are live at:</span><br />
        <code className="text-stone-700">/llms.txt</code> — plain-text site summary for LLM crawlers<br />
        <code className="text-stone-700">/sitemap.xml</code> — XML sitemap for search engines<br />
        <code className="text-stone-700">/robots.txt</code> — crawler rules referencing both above
      </div>

      {/* Theme & Design */}
      <SectionTitle title="Theme & Design" />
      <p className="text-[10px] font-sans text-stone-400 uppercase tracking-[0.3em] mb-6">
        Changes apply live to the entire site after saving.
      </p>

      {/* Colors */}
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.35em] text-stone-500 mb-3">Colours</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {[
          { key: 'theme.colorBg', label: 'Page Background' },
          { key: 'theme.colorNavBg', label: 'Navbar Background' },
          { key: 'theme.colorText', label: 'Body Text' },
          { key: 'theme.colorAccent', label: 'Accent / Buttons' },
          { key: 'theme.colorBorder', label: 'Border Colour' },
        ].map(({ key, label }) => {
          const val = key.split('.').reduce((o: any, k) => o?.[k], settings) ?? '#121212';
          return (
            <div key={key}>
              <label className={lc}>{label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={val.startsWith('rgba') ? '#121212' : val}
                  onChange={e => set(key, e.target.value)}
                  className="w-10 h-9 border border-stone-200 cursor-pointer p-0.5 bg-white"
                />
                <input
                  className={`${ic} flex-1 min-w-0 font-mono text-xs`}
                  value={val}
                  onChange={e => set(key, e.target.value)}
                  placeholder="#121212 or rgba(…)"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Typography */}
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.35em] text-stone-500 mb-3">Typography</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className={lc}>Serif Font <span className="text-stone-400 normal-case">(headings)</span></label>
          <select className={ic} value={settings.theme?.fontSerif ?? 'Noto Serif'} onChange={e => set('theme.fontSerif', e.target.value)}>
            {SERIF_FONTS.map(f => <option key={f}>{f}</option>)}
          </select>
          <p className="mt-1 font-sans text-[9px] text-stone-300" style={{ fontFamily: `"${settings.theme?.fontSerif ?? 'Noto Serif'}", serif` }}>
            The quick brown fox jumps over the lazy dog — 1984
          </p>
        </div>
        <div>
          <label className={lc}>Sans Font <span className="text-stone-400 normal-case">(body text, labels)</span></label>
          <select className={ic} value={settings.theme?.fontSans ?? 'Manrope'} onChange={e => set('theme.fontSans', e.target.value)}>
            {SANS_FONTS.map(f => <option key={f}>{f}</option>)}
          </select>
          <p className="mt-1 font-sans text-[9px] text-stone-300" style={{ fontFamily: `"${settings.theme?.fontSans ?? 'Manrope'}", sans-serif` }}>
            The quick brown fox jumps over the lazy dog — 1984
          </p>
        </div>
      </div>

      {/* Sizes */}
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.35em] text-stone-500 mb-3">Sizes & Spacing</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className={lc}>Hero Headline Size <span className="text-stone-400">({settings.theme?.heroFontSize ?? '72'}px)</span></label>
          <input
            type="range" min="40" max="120" step="2"
            value={settings.theme?.heroFontSize ?? '72'}
            onChange={e => set('theme.heroFontSize', e.target.value)}
            className="w-full accent-stone-900"
          />
          <div className="flex justify-between font-sans text-[9px] text-stone-300 mt-0.5"><span>40px</span><span>120px</span></div>
        </div>
        <div>
          <label className={lc}>Section Vertical Padding <span className="text-stone-400">({settings.theme?.sectionPadding ?? '96'}px)</span></label>
          <input
            type="range" min="32" max="192" step="8"
            value={settings.theme?.sectionPadding ?? '96'}
            onChange={e => set('theme.sectionPadding', e.target.value)}
            className="w-full accent-stone-900"
          />
          <div className="flex justify-between font-sans text-[9px] text-stone-300 mt-0.5"><span>32px</span><span>192px</span></div>
        </div>
      </div>

      {/* Button style */}
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.35em] text-stone-500 mb-3">Button Style</p>
      <div className="flex gap-3 mb-6">
        {(['sharp', 'rounded', 'pill'] as const).map(style => (
          <button
            key={style}
            type="button"
            onClick={() => set('theme.buttonStyle', style)}
            className={`px-5 py-2.5 font-sans text-[10px] font-bold uppercase tracking-[0.2em] border transition-all ${
              (settings.theme?.buttonStyle ?? 'sharp') === style
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'border-stone-200 text-stone-500 hover:border-stone-400'
            }`}
            style={{
              borderRadius: style === 'pill' ? '999px' : style === 'rounded' ? '8px' : '0px',
            }}
          >
            {style.charAt(0).toUpperCase() + style.slice(1)}
          </button>
        ))}
      </div>

      {/* Live preview swatch */}
      <div
        className="border border-stone-200 p-6 mb-6"
        style={{
          backgroundColor: settings.theme?.colorBg || '#FAF9F6',
          color: settings.theme?.colorText || '#121212',
        }}
      >
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.35em] text-stone-400 mb-4">Preview</p>
        <h3
          className="text-3xl italic tracking-tighter mb-3"
          style={{ fontFamily: `"${settings.theme?.fontSerif || 'Noto Serif'}", serif`, fontSize: `${Math.round(Number(settings.theme?.heroFontSize ?? 72) * 0.5)}px` }}
        >
          Archival Stone.
        </h3>
        <p className="text-sm font-light mb-4" style={{ fontFamily: `"${settings.theme?.fontSans || 'Manrope'}", sans-serif` }}>
          Premium natural stone for architectural masterpieces.
        </p>
        <button
          className="px-5 py-2 text-[10px] font-bold uppercase tracking-widest border"
          style={{
            borderRadius: settings.theme?.buttonStyle === 'pill' ? '999px' : settings.theme?.buttonStyle === 'rounded' ? '8px' : '0px',
            backgroundColor: settings.theme?.colorAccent || '#121212',
            borderColor: settings.theme?.colorAccent || '#121212',
            color: '#fff',
            fontFamily: `"${settings.theme?.fontSans || 'Manrope'}", sans-serif`,
          }}
        >
          Explore the Archive
        </button>
      </div>

      {/* Bottom save */}
      <div className="mt-10 pt-6 border-t border-stone-200 flex justify-end">
        <button
          onClick={onSave}
          disabled={saving}
          className="flex items-center gap-2 border border-stone-900 text-stone-900 px-8 py-3 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-black hover:text-white transition-all disabled:opacity-40"
        >
          {saved ? <><Check size={13} /> Saved</> : saving ? 'Saving…' : 'Save All Changes'}
        </button>
      </div>
    </div>
  );
}