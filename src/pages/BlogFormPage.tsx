import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Trash2 } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { uploadImage } from '../api/uploads'
import { RichTextEditor } from '../components/blog/RichTextEditor'
import type { BlogPost } from '../data/mock'
import { fetchBlogPosts, createBlogPost, updateBlogPost, deleteBlogPost } from '../api/blog'
import { paragraphsToHtml, htmlToParagraphs } from '../lib/blogContent'
import './BlogFormPage.css'

const CATEGORIES = [
  'Tips Berkendara',
  'Perawatan Mobil',
  'Rekomendasi',
  'Berita',
  'Panduan Sewa',
]

// Same limit as the server (crm-be/src/uploads.ts).
const MAX_IMAGE_BYTES = 8 * 1024 * 1024

function emptyPost(): Omit<BlogPost, 'slug'> {
  return {
    title: '',
    category: CATEGORIES[0],
    excerpt: '',
    content: [],
    author: '',
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    image: '',
  }
}

export function BlogFormPage() {
  const { slug } = useParams<{ slug: string }>()
  const isNew = !slug || slug === 'new'
  const navigate = useNavigate()

  const [loading, setLoading] = useState(!isNew)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [form, setForm] = useState<Omit<BlogPost, 'slug'>>(emptyPost())
  const [initialHtml, setInitialHtml] = useState('')
  const [contentHtml, setContentHtml] = useState('')
  const [uploading, setUploading] = useState(false)
  const [imageError, setImageError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setImageError('File harus berupa gambar (PNG, JPG, WEBP, atau SVG).')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Ukuran gambar maksimal 8MB.')
      return
    }
    setImageError('')
    setUploading(true)
    uploadImage(file)
      .then(({ url }) => setForm((f) => ({ ...f, image: url })))
      .catch((err: Error) => setImageError(err.message || 'Gagal mengunggah gambar.'))
      .finally(() => setUploading(false))
  }

  useEffect(() => {
    if (isNew) return
    fetchBlogPosts()
      .then((posts) => {
        const found = posts.find((p) => p.slug === slug)
        if (!found) {
          setError('Artikel tidak ditemukan.')
          return
        }
        setForm(found)
        const html = paragraphsToHtml(found.content)
        setInitialHtml(html)
        setContentHtml(html)
      })
      .catch(() => setError('Gagal memuat artikel.'))
      .finally(() => setLoading(false))
  }, [slug, isNew])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || !form.author.trim()) return

    const content = htmlToParagraphs(contentHtml)
    const payload = { ...form, content }

    const request = isNew ? createBlogPost(payload) : updateBlogPost(slug!, payload)
    request
      .then((saved) => {
        setForm(saved)
        const html = paragraphsToHtml(saved.content)
        setInitialHtml(html)
        setContentHtml(html)
        navigate(`/blog/${saved.slug}`, { replace: true })
      })
      .catch(() => setError('Gagal menyimpan artikel.'))
  }

  function handleDelete() {
    if (!slug) return
    deleteBlogPost(slug)
      .then(() => navigate('/blog', { replace: true }))
      .catch(() => setError('Gagal menghapus artikel.'))
  }

  if (loading) {
    return (
      <div className="blog-form-page" aria-busy="true" aria-label="Memuat artikel">
        <Skeleton width={120} height={13} />
        <Card className="blog-form-card">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="blog-form-skeleton-field">
              <Skeleton width={90} height={10} />
              <Skeleton height={38} />
            </div>
          ))}
          <div className="blog-form-skeleton-field">
            <Skeleton width={90} height={10} />
            <Skeleton height={220} />
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="blog-form-page">
      <Link to="/blog" className="blog-back-link">
        <ArrowLeft size={15} /> Kembali ke Blog
      </Link>

      <Card className="blog-form-card">
        {error && <p className="login-error">{error}</p>}

        <form className="blog-form" onSubmit={handleSubmit}>
          <label className="blog-field">
            <span>Judul</span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Judul artikel"
              required
            />
          </label>

          <div className="blog-field-row">
            <label className="blog-field">
              <span>Kategori</span>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="blog-field">
              <span>Penulis</span>
              <input
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                placeholder="Nama penulis"
                required
              />
            </label>
          </div>

          <div className="blog-field-row">
            <label className="blog-field">
              <span>Tanggal</span>
              <input
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                placeholder="24 Jul 2026"
              />
            </label>
          </div>

          <div className="blog-field">
            <span>Gambar (opsional)</span>
            <div className="blog-image-field">
              {uploading ? (
                <Skeleton width={160} height={96} />
              ) : form.image ? (
                <img src={form.image} alt="Preview gambar artikel" className="blog-image-preview" />
              ) : null}
              <div className="blog-image-actions">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} hidden />
                <button
                  type="button"
                  className="blog-image-upload-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <ImagePlus size={14} />{' '}
                  {uploading ? 'Mengunggah...' : form.image ? 'Ganti Gambar' : 'Unggah Gambar'}
                </button>
                {form.image && !uploading && (
                  <button
                    type="button"
                    className="blog-image-remove-btn"
                    onClick={() => setForm({ ...form, image: '' })}
                  >
                    Hapus Gambar
                  </button>
                )}
              </div>
              {imageError && <span className="blog-image-error">{imageError}</span>}
            </div>
          </div>

          <label className="blog-field">
            <span>Ringkasan (opsional)</span>
            <input
              value={form.excerpt ?? ''}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              placeholder="Ringkasan singkat untuk daftar artikel"
            />
          </label>

          <label className="blog-field">
            <span>Isi Artikel</span>
            <RichTextEditor key={slug ?? 'new'} initialHtml={initialHtml} onChange={setContentHtml} />
          </label>

          <div className="blog-form-actions">
            <Button type="submit" disabled={uploading}>
              {isNew ? 'Terbitkan Artikel' : 'Simpan Perubahan'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigate('/blog')}>
              Batal
            </Button>
            {!isNew && (
              <button
                type="button"
                className="blog-delete-link"
                onClick={() => (confirmDelete ? handleDelete() : setConfirmDelete(true))}
              >
                <Trash2 size={14} /> {confirmDelete ? 'Yakin hapus?' : 'Hapus Artikel'}
              </button>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}
