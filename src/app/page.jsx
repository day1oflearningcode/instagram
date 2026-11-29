
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, MessageCircle, Home, Search, PlusSquare, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export default function HomePage() {
  const router = useRouter()
  const [posts, setPosts] = useState([])
  const [user, setUser] = useState(null)
  const [liking, setLiking] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadPosts() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        setUser(user)

        const { data: posts, error: postError } = await supabase
          .from('posts')
          .select('id, user_id, image_url, caption, created_at')
          .order('created_at', { ascending: false })

        if (postError) throw postError

        const { data: likes, error: likeError } = await supabase
          .from('likes')
          .select('post_id, user_id')

        if (likeError) throw likeError

        const ids = [...new Set(posts.map(post => post.user_id))]
        let profiles = []

        if (ids.length) {
          const { data, error } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .in('id', ids)

          if (error) throw error
          profiles = data || []
        }

        setPosts(posts.map(post => {
          const postLikes = likes.filter(like => like.post_id === post.id)

          return {
            ...post,
            profile: profiles.find(profile => profile.id === post.user_id),
            likes: postLikes.length,
            liked: postLikes.some(like => like.user_id === user?.id)
          }
        }))
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadPosts()
  }, [])

  async function handleLike(post) {
    if (!user) return router.push('/login')
    if (liking.includes(post.id)) return

    setLiking(current => [...current, post.id])

    try {
      const request = post.liked
        ? supabase.from('likes').delete()
            .eq('post_id', post.id).eq('user_id', user.id)
        : supabase.from('likes').insert({
            post_id: post.id,
            user_id: user.id
          })

      const { error } = await request
      if (error) throw error

      setPosts(current => current.map(item =>
        item.id === post.id
          ? {
              ...item,
              liked: !post.liked,
              likes: item.likes + (post.liked ? -1 : 1)
            }
          : item
      ))
    } catch (err) {
      setError(err.message)
    } finally {
      setLiking(current => current.filter(id => id !== post.id))
    }
  }

  const navButton = "flex items-center gap-4 rounded-lg p-3 text-base transition hover:bg-[#1a1a1a] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0095f6]"

  return (
    <main className="min-h-screen bg-black text-white">

      {/* Desktop sidebar */}
      <aside className="fixed hidden md:flex flex-col w-[245px] h-screen border-r border-[#262626] p-6">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="text-2xl font-bold text-left mb-10"
        >
          Instagram
        </button>

        <nav className="flex flex-col gap-3">
          <button type="button" onClick={() => router.push('/')} className={navButton}>
            <Home size={24} /> Home
          </button>

          <button type="button" onClick={() => router.push('/search')} className={navButton}>
            <Search size={24} /> Search
          </button>

          <button type="button" onClick={() => router.push('/create-post')} className={navButton}>
            <PlusSquare size={24} /> Create
          </button>

          <button type="button" onClick={() => router.push('/profile')} className={navButton}>
            <UserRound size={24} /> Profile
          </button>
        </nav>
      </aside>

      {/* Mobile header */}
      <header className="md:hidden flex items-center justify-between p-5 border-b border-[#262626]">
        <h1 className="text-2xl font-bold">Instagram</h1>

        <button
          type="button"
          onClick={() => router.push('/create-post')}
          aria-label="Create a post"
          className="rounded-lg p-2 text-[#0095f6] hover:bg-[#1a1a1a]"
        >
          <PlusSquare size={25} />
        </button>
      </header>

      {/* Feed */}
      <section className="md:ml-[245px] flex justify-center px-4 py-8">
        <div className="w-full max-w-[470px]">

          {loading && (
            <p className="text-center text-gray-400 py-10">
              Loading posts...
            </p>
          )}

          {error && (
            <p role="alert" className="text-center text-red-400 text-sm py-4">
              {error}
            </p>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="text-center py-20">
              <p className="text-gray-400">No posts yet.</p>
              <button
                type="button"
                onClick={() => router.push('/create-post')}
                className="text-[#0095f6] font-semibold mt-3 hover:text-blue-400"
              >
                Create your first post
              </button>
            </div>
          )}

          {posts.map(post => {
            const name = post.profile?.username || post.profile?.full_name || 'User'

            return (
              <article key={post.id} className="mb-8 border-b border-[#262626] pb-6">

                {/* User information */}
                <button
                  type="button"
                  onClick={() => router.push(`/profile/${post.user_id}`)}
                  className="flex items-center gap-3 mb-3 rounded-lg text-left hover:opacity-80 transition"
                >
                  {post.profile?.avatar_url ? (
                    <img
                      src={post.profile.avatar_url}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#262626] flex items-center justify-center font-semibold">
                      {name[0]?.toUpperCase()}
                    </div>
                  )}

                  <div>
                    <p className="text-sm font-semibold">{name}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(post.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </button>

                {/* Post image */}
                <img
                  src={post.image_url}
                  alt="Post"
                  className="w-full max-h-[600px] object-contain rounded-md bg-[#121212]"
                />

                {/* Like and comment buttons */}
                <div className="flex items-center gap-4 pt-3">

                  <button
                    type="button"
                    onClick={() => handleLike(post)}
                    disabled={liking.includes(post.id)}
                    aria-label={post.liked ? 'Unlike post' : 'Like post'}
                    aria-pressed={post.liked}
                    className={`transition-transform hover:scale-110 active:scale-95 disabled:opacity-50 ${
                      post.liked ? 'text-red-500' : 'text-white hover:text-red-400'
                    }`}
                  >
                    <Heart
                      size={26}
                      fill={post.liked ? 'currentColor' : 'none'}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push(`/comments/${post.id}`)}
                    aria-label="View comments"
                    className="text-white hover:text-gray-400 transition-transform hover:scale-110 active:scale-95"
                  >
                    <MessageCircle size={25} />
                  </button>

                </div>

                {/* Like count and caption */}
                <p className="text-sm font-semibold mt-2">
                  {post.likes} likes
                </p>

                {post.caption && (
                  <p className="text-sm break-words mt-2">
                    <strong className="mr-2">{name}</strong>
                    {post.caption}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => router.push(`/comments/${post.id}`)}
                  className="text-sm text-gray-500 mt-2 hover:text-gray-300 transition"
                >
                  View comments
                </button>

              </article>
            )
          })}

        </div>
      </section>
    </main>
  )
}
