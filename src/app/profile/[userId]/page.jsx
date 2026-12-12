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
  const [followers, setFollowers] = useState([])
  const [following, setFollowing] = useState([])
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

        const { data: posts, error: postsError } = await supabase
          .from('posts')
          .select('id, image_url, caption')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })

        if (postsError) throw postsError

        const { data: followers, error: followersError } = await supabase
          .from('follows')
          .select('follower_id, following_id')
          .eq('following_id', userId)

        if (followersError) throw followersError

        const { data: following, error: followingError } = await supabase
          .from('follows')
          .select('follower_id, following_id')
          .eq('follower_id', userId)

        if (followingError) throw followingError

        if (!active) return

        setUser(user)
        setProfile(profile)
        setPosts(posts || [])
        setFollowers(followers || [])
        setFollowing(following || [])
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    if (userId) loadProfile()

    return () => {
      active = false
    }
  }, [userId])

  const isMe = user?.id === userId
  const amIFollowing = followers.some(
    follow => follow.follower_id === user?.id
  )

  async function handleFollow() {
    if (!user) return router.push('/login')
    if (saving || isMe) return

    setSaving(true)
    setError('')

    try {
      if (amIFollowing) {
        const { error } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', userId)

        if (error) throw error

        setFollowers(current =>
          current.filter(follow => follow.follower_id !== user.id)
        )
      } else {
        const { error } = await supabase
          .from('follows')
          .insert({
            follower_id: user.id,
            following_id: userId
          })

        if (error) throw error

        setFollowers(current => [
          ...current,
          { follower_id: user.id, following_id: userId }
        ])
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-black text-white p-10 text-center">
        Loading profile...
      </main>
    )
  }

  if (error && !profile) {
    return (
      <main className="min-h-screen bg-black text-red-400 p-10">
        {error}
      </main>
    )
  }

  const name = profile.username || profile.full_name || 'User'

  return (
    <main className="min-h-screen bg-black text-white">
      <section className="max-w-[850px] mx-auto px-5 py-8">

        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm text-gray-400 hover:text-white mb-8"
        >
          ← Back
        </button>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 sm:gap-16 border-b border-[#262626] pb-10">

          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt="Profile"
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover"
            />
          ) : (
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-[#262626] flex items-center justify-center text-4xl">
              {name[0]?.toUpperCase()}
            </div>
          )}

          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-xl mb-5">{name}</h1>

            {isMe ? (
              <button
                type="button"
                onClick={() => router.push('/profile')}
                className="bg-[#363636] hover:bg-[#444] px-5 py-2 rounded-lg text-sm font-semibold"
              >
                Edit profile
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFollow}
                disabled={saving}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  amIFollowing
                    ? 'bg-[#262626] hover:bg-[#363636] text-white'
                    : 'bg-[#0095f6] hover:bg-[#1877f2] text-white'
                } disabled:opacity-70`}
              >
                {saving
                  ? 'Please wait...'
                  : amIFollowing
                    ? 'Unfollow'
                    : 'Follow'}
              </button>
            )}

            <div className="flex justify-center sm:justify-start gap-8 mt-6 text-sm">
              <p><strong>{posts.length}</strong> posts</p>
              <p><strong>{followers.length}</strong> followers</p>
              <p><strong>{following.length}</strong> following</p>
            </div>

            {profile.full_name && (
              <p className="font-semibold text-sm mt-5">
                {profile.full_name}
              </p>
            )}

            {profile.bio && (
              <p className="text-sm text-gray-300 mt-1 whitespace-pre-wrap">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-red-400 text-sm text-center mt-4">
            {error}
          </p>
        )}

        <h2 className="text-center text-xs font-semibold tracking-widest py-6">
          POSTS
        </h2>

        {posts.length === 0 ? (
          <p className="text-center text-gray-500 py-12">
            No posts yet.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-1 sm:gap-4">
            {posts.map(post => (
              <button
                key={post.id}
                type="button"
                onClick={() => router.push(`/comments/${post.id}`)}
                className="aspect-square bg-[#121212] overflow-hidden"
              >
                <img
                  src={post.image_url}
                  alt={post.caption || 'Post'}
                  className="w-full h-full object-cover hover:opacity-75 transition"
                />
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
