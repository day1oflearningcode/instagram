'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Grid3X3, Settings, PlusSquare } from 'lucide-react'

const supabase = createClient()

export default function Profile() {
  const router = useRouter()

  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState(null)
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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

  async function handleSave(e) {
    e.preventDefault()
    if (!username.trim() || saving) return

    setSaving(true)
    setError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Please log in again')

      let avatarUrl = profile?.avatar_url

      if (avatar) {
        const path = `${user.id}/${crypto.randomUUID()}-${avatar.name}`

        const { error } = await supabase.storage
          .from('avatars')
          .upload(path, avatar)

        if (error) throw error

        avatarUrl = supabase.storage
          .from('avatars')
          .getPublicUrl(path).data.publicUrl
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({
          username: username.trim(),
          bio: bio.trim(),
          avatar_url: avatarUrl
        })
        .eq('id', user.id)
        .select('id, username, full_name, avatar_url, bio')
        .single()

      if (error) throw error

      setProfile(data)
      setAvatar(null)
      setEditing(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-black text-white p-10 text-center">Loading profile...</main>
  }

  if (error && !profile) {
    return <main className="min-h-screen bg-black text-red-400 p-10">{error}</main>
  }

  const name = profile?.username || profile?.full_name || 'User'

  return (
    <main className="min-h-screen bg-black text-white">

      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between bg-black/90 backdrop-blur border-b border-[#262626] px-5 py-4">
        <button type="button" onClick={() => router.push('/')}
          className="text-xl font-bold">
          Instagram
        </button>

        <div className="flex gap-4">
          <button type="button" onClick={() => router.push('/create-post')}
            aria-label="Create post"
            className="hover:text-gray-400">
            <PlusSquare size={23} />
          </button>
          <button type="button" onClick={() => setEditing(!editing)}
            aria-label="Edit profile"
            className="hover:text-gray-400">
            <Settings size={23} />
          </button>
        </div>
      </header>

      <section className="max-w-4xl mx-auto px-4 sm:px-8">

        {/* Profile information */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 sm:gap-16 py-10 sm:py-14 border-b border-[#262626]">

          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt="Profile"
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover"
            />
          ) : (
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-[#262626] flex items-center justify-center text-4xl font-semibold">
              {name[0]?.toUpperCase()}
            </div>
          )}

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
              <h1 className="text-xl">{name}</h1>

              <button type="button" onClick={() => setEditing(!editing)}
                className="bg-[#363636] hover:bg-[#444] px-5 py-2 rounded-lg text-sm font-semibold transition">
                Edit profile
              </button>
            </div>

            <div className="flex justify-center sm:justify-start gap-10 mb-5 text-sm">
              <p><strong>{posts.length}</strong> posts</p>
            </div>

            <p className="text-sm font-semibold mb-1">{profile?.full_name || ''}</p>
            <p className="text-sm text-gray-300 whitespace-pre-wrap">{profile?.bio || ''}</p>
          </div>
        </div>

        {/* Edit profile */}
        {editing && (
          <form onSubmit={handleSave}
            className="max-w-md mx-auto py-8 space-y-5 border-b border-[#262626]">

            <h2 className="text-lg font-semibold">Edit profile</h2>

            <label className="block text-sm">
              Profile picture
              <input type="file" accept="image/*"
                onChange={e => setAvatar(e.target.files?.[0] || null)}
                className="block w-full mt-2 text-sm text-gray-400" />
            </label>

            <label className="block text-sm">
              Username
              <input value={username}
                onChange={e => setUsername(e.target.value)}
                required maxLength={30}
                className="w-full bg-[#1a1a1a] border border-[#363636] rounded-lg p-3 mt-2 outline-none focus:border-gray-500" />
            </label>

            <label className="block text-sm">
              Bio
              <textarea value={bio}
                onChange={e => setBio(e.target.value)}
                maxLength={150} rows={3}
                className="w-full bg-[#1a1a1a] border border-[#363636] rounded-lg p-3 mt-2 outline-none focus:border-gray-500 resize-none" />
            </label>

            {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}

            <div className="flex gap-3">
              <button disabled={saving}
                className="bg-[#0095f6] hover:bg-blue-600 px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
                {saving ? 'Saving...' : 'Save changes'}
              </button>

              <button type="button"
                onClick={() => {
                  setUsername(profile?.username || '')
                  setBio(profile?.bio || '')
                  setAvatar(null)
                  setError('')
                  setEditing(false)
                }}
                className="bg-[#363636] hover:bg-[#444] px-5 py-2 rounded-lg text-sm">
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Posts section */}
        <div className="flex justify-center border-t border-[#262626]">
          <div className="flex items-center gap-2 py-4 border-t border-white text-xs font-semibold tracking-widest">
            <Grid3X3 size={13} />
            POSTS
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-16">
            <div className="mx-auto w-16 h-16 rounded-full border-2 border-white flex items-center justify-center mb-4">
              <PlusSquare size={30} />
            </div>
            <h2 className="text-xl font-semibold mb-2">Share your first photo</h2>
            <p className="text-sm text-gray-400 mb-5">Your posts will appear here.</p>
            <button type="button" onClick={() => router.push('/create-post')}
              className="text-[#0095f6] font-semibold text-sm hover:text-blue-400">
              Create post
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1 sm:gap-4 pb-10">
            {posts.map(post => (
              <div key={post.id}
                className="relative aspect-square overflow-hidden bg-[#121212]">
                <img src={post.image_url} alt="Your post"
                  className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}

      </section>
    </main>
  )
}
