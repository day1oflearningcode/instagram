'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Grid3X3, PlusSquare, ArrowLeft, X, Camera, Check } from 'lucide-react'

const supabase = createClient()

export default function Profile() {
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return router.push('/login')

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url, bio')
          .eq('id', user.id)
          .maybeSingle()
        if (error) throw error

        const { data: posts, error: postError } = await supabase
          .from('posts')
          .select('id, image_url')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
        if (postError) throw postError

        setProfile(profile)
        setPosts(posts || [])
        setUsername(profile?.username || '')
        setBio(profile?.bio || '')
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [router])

  useEffect(() => {
    if (!avatar) {
      setAvatarPreview('')
      return
    }
    const url = URL.createObjectURL(avatar)
    setAvatarPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [avatar])

  function openEditor() {
    setUsername(profile?.username || '')
    setBio(profile?.bio || '')
    setAvatar(null)
    setError('')
    setSaved(false)
    setEditing(true)
  }

  function closeEditor() {
    if (saving) return
    setEditing(false)
    setAvatar(null)
    setError('')
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!username.trim() || saving) return
    setSaving(true)
    setError('')
    setSaved(false)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Please log in again')

      let avatarUrl = profile?.avatar_url
      if (avatar) {
        const path = `${user.id}/${crypto.randomUUID()}-${avatar.name}`
        const { error: uploadError } = await supabase.storage.from('avatars').upload(path, avatar)
        if (uploadError) throw uploadError
        avatarUrl = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({ username: username.trim(), bio: bio.trim(), avatar_url: avatarUrl })
        .eq('id', user.id)
        .select('id, username, full_name, avatar_url, bio')
        .single()
      if (error) throw error

      setProfile(data)
      setAvatar(null)
      setSaved(true)
      setEditing(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-black p-8 text-white"><div className="page-enter mx-auto max-w-4xl animate-pulse"><div className="h-8 w-40 rounded bg-white/10" /><div className="mt-12 flex gap-8"><div className="h-32 w-32 rounded-full bg-white/10" /><div className="flex-1 space-y-4 pt-4"><div className="h-5 w-40 rounded bg-white/10" /><div className="h-4 w-64 rounded bg-white/10" /></div></div></div></main>
  }

  if (error && !profile) return <main className="min-h-screen bg-black p-10 text-red-400">{error}</main>

  const name = profile?.username || profile?.full_name || 'User'

  return (
    <main className="page-enter min-h-screen bg-black text-white">
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-black/80 px-5 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => router.push('/')} aria-label="Home" className="rounded-full p-2 text-white/60 transition hover:bg-white/10 hover:text-white"><ArrowLeft size={20} /></button>
            <div><p className="text-[10px] uppercase tracking-[.2em] text-white/35">Your account</p><h1 className="text-lg font-semibold">{name}</h1></div>
          </div>
          <button type="button" onClick={() => router.push('/create-post')} aria-label="Create post" className="rounded-full p-2.5 text-white/70 transition hover:bg-white/10 hover:text-white"><PlusSquare size={21} /></button>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-8">
        <div className="flex flex-col items-center gap-7 border-b border-white/[0.09] py-10 sm:flex-row sm:items-start sm:gap-14 sm:py-14">
          <div className="shrink-0">
            {profile?.avatar_url ? <img src={profile.avatar_url} alt="Profile" className="h-28 w-28 rounded-full object-cover ring-2 ring-white/15 sm:h-36 sm:w-36" /> : <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#222] text-4xl font-semibold sm:h-36 sm:w-36">{name[0]?.toUpperCase()}</div>}
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <h2 className="text-xl font-normal">{name}</h2>
              <button type="button" onClick={openEditor} className="rounded-lg bg-[#363636] px-4 py-2 text-sm font-semibold transition hover:bg-[#454545] active:scale-[.97]">Edit profile</button>
            </div>
            <div className="mt-7 flex justify-center gap-8 text-sm sm:justify-start sm:gap-10">
              <p><strong className="text-base">{posts.length}</strong><span className="ml-1.5 text-white/65">posts</span></p>
            </div>
            {profile?.full_name && <p className="mt-6 text-sm font-semibold">{profile.full_name}</p>}
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-white/75">{profile?.bio || 'Add a bio to tell people about yourself.'}</p>
          </div>
        </div>

        <div className="flex items-center justify-center border-b border-white/[0.09]">
          <div className="flex items-center gap-2 border-t border-white py-4 text-xs font-semibold tracking-[.2em]"><Grid3X3 size={14} /> POSTS</div>
        </div>

        {posts.length === 0 ? (
          <div className="py-20 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/[0.035]"><PlusSquare size={27} className="text-white/65" /></div>
            <h2 className="text-lg font-semibold">Share your first photo</h2>
            <p className="mt-2 text-sm text-white/40">Your posts will appear here.</p>
            <button type="button" onClick={() => router.push('/create-post')} className="mt-5 rounded-lg bg-[#0095f6] px-5 py-2.5 text-sm font-semibold hover:bg-[#1877f2]">Create post</button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 pt-4 sm:gap-4">
            {posts.map((post, index) => (
              <button key={post.id} type="button" onClick={() => router.push(`/comments/${post.id}`)} style={{ animationDelay: `${index * 35}ms` }} className="post-enter group relative aspect-square overflow-hidden rounded-sm bg-[#111]">
                <img src={post.image_url} alt="Your post" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] group-hover:opacity-80" />
              </button>
            ))}
          </div>
        )}
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) closeEditor() }}>
          <form onSubmit={handleSave} className="post-enter w-full max-w-[440px] overflow-hidden rounded-xl border border-white/10 bg-[#262626] shadow-2xl">
            <div className="relative flex items-center justify-center border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-semibold">Edit profile</h2>
              <button type="button" onClick={closeEditor} aria-label="Close" className="absolute right-4 rounded-full p-1.5 text-white/65 transition hover:bg-white/10 hover:text-white"><X size={19} /></button>
            </div>

            <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5 sm:p-7">
              <div className="flex items-center gap-4 rounded-xl bg-[#363636] p-4">
                {avatarPreview || profile?.avatar_url ? (
                  <img src={avatarPreview || profile.avatar_url} alt="Profile preview" className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#555] text-xl font-semibold">{name[0]?.toUpperCase()}</div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{name}</p>
                  <p className="mt-0.5 text-xs text-white/50">Profile photo</p>
                </div>
                <label className="cursor-pointer rounded-lg bg-[#0095f6] px-3 py-2 text-xs font-semibold transition hover:bg-[#1877f2] active:scale-95">
                  Change photo
                  <input type="file" accept="image/*" onChange={e => setAvatar(e.target.files?.[0] || null)} className="hidden" />
                </label>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Username</span>
                <input value={username} onChange={e => setUsername(e.target.value)} required maxLength={30} className="w-full rounded-lg border border-white/15 bg-[#1a1a1a] px-3 py-3 text-sm outline-none transition focus:border-white/40" />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Bio</span>
                <textarea value={bio} onChange={e => setBio(e.target.value)} maxLength={150} rows={4} placeholder="Write something about yourself..." className="w-full resize-none rounded-lg border border-white/15 bg-[#1a1a1a] px-3 py-3 text-sm outline-none transition focus:border-white/40" />
                <span className="mt-1 block text-right text-xs text-white/40">{bio.length}/150</span>
              </label>

              {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
              <button type="submit" disabled={saving || !username.trim()} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0095f6] py-3 text-sm font-semibold transition hover:bg-[#1877f2] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50">
                {saving ? 'Saving...' : <><Check size={17} /> Save changes</>}
              </button>
            </div>
          </form>
        </div>
      )}
      {saved && <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/10 bg-[#262626] px-5 py-3 text-sm font-medium shadow-xl">Profile updated</div>}
    </main>
  )
}
