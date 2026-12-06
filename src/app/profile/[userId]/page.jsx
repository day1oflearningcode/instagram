
'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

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
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, bio')
        .eq('id', userId)
        .maybeSingle()

      if (error || !profile) {
        setError(error?.message || 'Profile not found')
        setLoading(false)
        return
      }

      const { data: posts } = await supabase
        .from('posts')
        .select('id, image_url, caption')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      const { count: followers } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', userId)

      const { count: following } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', userId)

      if (user && user.id !== userId) {
        const { data } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', userId)
          .maybeSingle()

        setFollowingUser(!!data)
      }

      setProfile(profile)
      setPosts(posts || [])
      setFollowers(followers || 0)
      setFollowing(following || 0)
      setLoading(false)
    }

    if (userId) loadProfile()
  }, [userId])

  async function handleFollow() {
    if (!user) return router.push('/login')
    if (saving || followingUser || user.id === userId) return

    setSaving(true)
    setError('')

    const { error } = await supabase
      .from('follows')
      .insert({
        follower_id: user.id,
        following_id: userId
      })

    if (error) {
      setError(error.message)
    } else {
      setFollowingUser(true)
      setFollowers(count => count + 1)
    }

    setSaving(false)
  }

  if (loading) {
    return <main className="min-h-screen bg-black text-white p-10">Loading...</main>
  }

  if (error && !profile) {
    return <main className="min-h-screen bg-black text-red-500 p-10">{error}</main>
  }

  const name = profile.username || profile.full_name || 'User'
  const ownProfile = user?.id === userId

  return (
    <main className="min-h-screen bg-black text-white">
      <section className="max-w-[850px] mx-auto p-5 py-10">

        <button onClick={() => router.back()} className="mb-8 text-gray-400">
          ← Back
        </button>

        <div className="flex items-center gap-6 border-b border-[#262626] pb-8">

          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="w-24 h-24 sm:w-36 sm:h-36 rounded-full object-cover" />
          ) : (
            <div className="w-24 h-24 sm:w-36 sm:h-36 rounded-full bg-[#262626] flex items-center justify-center text-3xl">
              {name[0]?.toUpperCase()}
            </div>
          )}

          <div className="flex-1">
            <h1 className="text-xl font-semibold">{name}</h1>

            {ownProfile ? (
              <button onClick={() => router.push('/profile')} className="mt-3 bg-[#262626] rounded-lg px-5 py-2">
                Edit profile
              </button>
            ) : (
              <button
                onClick={handleFollow}
                disabled={saving || followingUser}
                className="mt-3 bg-[#0095f6] rounded-lg px-5 py-2 disabled:opacity-50"
              >
                {saving ? 'Please wait...' : followingUser ? 'Following' : 'Follow'}
              </button>
            )}

            <div className="flex gap-5 text-sm mt-5">
              <span>{posts.length} posts</span>
              <span>{followers} followers</span>
              <span>{following} following</span>
            </div>

            {profile.bio && <p className="mt-3 text-sm">{profile.bio}</p>}
          </div>
        </div>

        {error && <p className="text-red-500 text-sm mt-3">{error}</p>}

        <h2 className="text-center text-sm font-semibold py-6">POSTS</h2>

        {posts.length === 0 ? (
          <p className="text-center text-gray-500 py-12">No posts yet.</p>
        ) : (
          <div className="grid grid-cols-3 gap-1 sm:gap-4">
            {posts.map(post => (
              <button
                key={post.id}
                onClick={() => router.push(`/comments/${post.id}`)}
                className="aspect-square bg-[#121212] overflow-hidden"
              >
                <img src={post.image_url} alt={post.caption || 'Post'} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

      </section>
    </main>
  )
}
