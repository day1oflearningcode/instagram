'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, Grid3X3 } from 'lucide-react'

const supabase = createClient()

export default function UserProfile() {
  const { userId } = useParams()
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [user, setUser] = useState(null)
  const [followingUser, setFollowingUser] = useState(false)
  const [followers, setFollowers] = useState(0)
  const [following, setFollowing] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url, bio')
          .eq('id', userId)
          .maybeSingle()

        if (profileError) throw profileError
        if (!profile) throw new Error('Profile not found')

        const { data: posts, error: postError } = await supabase
          .from('posts')
          .select('id, image_url, caption')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
        if (postError) throw postError

        const { count: followerCount, error: followerError } = await supabase
          .from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId)
        if (followerError) throw followerError

        const { count: followingCount, error: followingError } = await supabase
          .from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId)
        if (followingError) throw followingError

        let isFollowing = false
        if (user && user.id !== userId) {
          const { data, error } = await supabase.from('follows')
            .select('id').eq('follower_id', user.id).eq('following_id', userId).maybeSingle()
          if (error) throw error
          isFollowing = !!data
        }

        if (!active) return
        setUser(user)
        setProfile(profile)
        setPosts(posts || [])
        setFollowers(followerCount || 0)
        setFollowing(followingCount || 0)
        setFollowingUser(isFollowing)
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    if (userId) loadProfile()
    return () => { active = false }
  }, [userId])

  async function handleFollow() {
    if (!user) return router.push('/login')
    if (saving || user.id === userId) return

    const wasFollowing = followingUser
    setSaving(true)
    setError('')
    setFollowingUser(!wasFollowing)
    setFollowers(count => count + (wasFollowing ? -1 : 1))

    try {
      const request = wasFollowing
        ? supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', userId)
        : supabase.from('follows').insert({ follower_id: user.id, following_id: userId })

      const { error } = await request
      if (error) throw error
    } catch (err) {
      setFollowingUser(wasFollowing)
      setFollowers(count => count + (wasFollowing ? 1 : -1))
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-black p-8 text-white"><div className="page-enter mx-auto max-w-4xl animate-pulse"><div className="h-8 w-32 rounded bg-white/10" /><div className="mt-12 flex gap-8"><div className="h-32 w-32 rounded-full bg-white/10" /><div className="flex-1 space-y-4 pt-4"><div className="h-5 w-40 rounded bg-white/10" /><div className="h-4 w-64 rounded bg-white/10" /></div></div></div></main>
  }

  if (error && !profile) return <main className="min-h-screen bg-black p-10 text-red-400">{error}</main>

  const name = profile.username || profile.full_name || 'User'
  const ownProfile = user?.id === userId

  return (
    <main className="page-enter min-h-screen bg-black text-white">
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-black/80 px-5 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <button type="button" onClick={() => router.back()} aria-label="Go back" className="rounded-xl p-2 text-white/60 hover:bg-white/10 hover:text-white"><ArrowLeft size={20} /></button>
          <div><p className="text-[10px] uppercase tracking-[.2em] text-white/35">Profile</p><h1 className="text-lg font-semibold">{name}</h1></div>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-8">
        <div className="flex flex-col items-center gap-7 border-b border-white/[0.09] py-10 sm:flex-row sm:items-start sm:gap-14 sm:py-14">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="Profile" className="h-28 w-28 shrink-0 rounded-full object-cover ring-2 ring-white/15 ring-offset-4 ring-offset-black sm:h-36 sm:w-36" />
          ) : (
            <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#333] to-[#151515] text-4xl font-semibold ring-2 ring-white/15 ring-offset-4 ring-offset-black sm:h-36 sm:w-36">{name[0]?.toUpperCase()}</div>
          )}

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 className="text-xl font-normal">{name}</h2>
            <div className="mt-4 flex justify-center gap-2 sm:justify-start">
              {ownProfile ? (
                <button type="button" onClick={() => router.push('/profile')} className="rounded-xl bg-white/[0.09] px-5 py-2.5 text-sm font-semibold hover:bg-white/[0.15]">Edit profile</button>
              ) : (
                <button type="button" onClick={handleFollow} disabled={saving} className={`min-w-28 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${followingUser ? 'bg-white/[0.10] text-white hover:bg-white/[0.16]' : 'bg-[#0095f6] text-white hover:bg-[#1877f2]'} disabled:opacity-60`}>
                  {saving ? 'Please wait...' : followingUser ? 'Following' : 'Follow'}
                </button>
              )}
              {!ownProfile && <button type="button" onClick={() => router.push('/search')} className="rounded-xl bg-white/[0.09] px-5 py-2.5 text-sm font-semibold hover:bg-white/[0.15]">Find people</button>}
            </div>

            <div className="mt-7 flex justify-center gap-7 text-sm sm:justify-start sm:gap-10">
              <p><strong className="text-base">{posts.length}</strong><span className="ml-1.5 text-white/55">posts</span></p>
              <p><strong className="text-base">{followers}</strong><span className="ml-1.5 text-white/55">followers</span></p>
              <p><strong className="text-base">{following}</strong><span className="ml-1.5 text-white/55">following</span></p>
            </div>

            {profile.full_name && <p className="mt-6 text-sm font-semibold">{profile.full_name}</p>}
            {profile.bio && <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-white/65">{profile.bio}</p>}
          </div>
        </div>

        {error && <p role="alert" className="mt-4 text-center text-sm text-red-400">{error}</p>}

        <div className="flex items-center justify-center border-b border-white/[0.09]">
          <div className="flex items-center gap-2 border-t border-white py-4 text-xs font-semibold tracking-[.2em]"><Grid3X3 size={14} /> POSTS</div>
        </div>

        {posts.length === 0 ? (
          <div className="py-20 text-center"><p className="text-sm text-white/40">No posts yet.</p></div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 pt-4 sm:gap-4">
            {posts.map((post, index) => (
              <button key={post.id} type="button" onClick={() => router.push(`/comments/${post.id}`)} style={{ animationDelay: `${index * 35}ms` }} className="post-enter group relative aspect-square overflow-hidden rounded-md bg-[#111]">
                <img src={post.image_url} alt={post.caption || 'Post'} className="h-full w-full object-cover transition duration-500 group-hover:scale-105 group-hover:opacity-75" />
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
