'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, MessageCircle, Home, Search, PlusSquare, UserRound, MoreHorizontal } from 'lucide-react'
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

        const ids = [...new Set((posts || []).map(post => post.user_id))]
        let profiles = []

        if (ids.length) {
          const { data, error } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .in('id', ids)

          if (error) throw error
          profiles = data || []
        }

        setPosts((posts || []).map(post => {
          const postLikes = (likes || []).filter(like => like.post_id === post.id)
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
    const wasLiked = post.liked

    // Update immediately so the interaction feels instant.
    setPosts(current => current.map(item =>
      item.id === post.id
        ? { ...item, liked: !wasLiked, likes: item.likes + (wasLiked ? -1 : 1) }
        : item
    ))

    try {
      const request = wasLiked
        ? supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', user.id)
        : supabase.from('likes').insert({ post_id: post.id, user_id: user.id })

      const { error } = await request
      if (error) throw error
    } catch (err) {
      setPosts(current => current.map(item =>
        item.id === post.id
          ? { ...item, liked: wasLiked, likes: item.likes + (wasLiked ? 1 : -1) }
          : item
      ))
      setError(err.message)
    } finally {
      setLiking(current => current.filter(id => id !== post.id))
    }
  }

  const navButton = "group flex items-center gap-4 rounded-xl px-4 py-3.5 text-[15px] text-[#e7e7e7] transition-all duration-200 hover:bg-white/[0.08] hover:text-white hover:translate-x-0.5 active:scale-[.98]"

  return (
    <main className="min-h-screen bg-black text-white">
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-[245px] flex-col border-r border-white/[0.09] bg-black/85 px-5 py-8 backdrop-blur-xl md:flex">
        <button type="button" onClick={() => router.push('/')} className="mb-11 px-3 text-left text-[27px] font-semibold tracking-tight hover:opacity-75">
          Instagram
        </button>

        <nav className="flex flex-col gap-2">
          <button type="button" onClick={() => router.push('/')} className={navButton}>
            <Home size={23} strokeWidth={1.8} /> <span>Home</span>
          </button>
          <button type="button" onClick={() => router.push('/search')} className={navButton}>
            <Search size={23} strokeWidth={1.8} /> <span>Search</span>
          </button>
          <button type="button" onClick={() => router.push('/create-post')} className={navButton}>
            <PlusSquare size={23} strokeWidth={1.8} /> <span>Create</span>
          </button>
          <button type="button" onClick={() => router.push('/profile')} className={navButton}>
            <UserRound size={23} strokeWidth={1.8} /> <span>Profile</span>
          </button>
        </nav>

        <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
          <p className="text-sm font-medium text-white/90">Your space</p>
          <p className="mt-1 text-xs leading-5 text-white/40">Share a moment with your community.</p>
          <button type="button" onClick={() => router.push('/create-post')} className="mt-3 text-xs font-semibold text-[#4daeff] hover:text-white">
            Create a post →
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.09] bg-black/80 px-5 py-4 backdrop-blur-xl md:hidden">
        <button type="button" onClick={() => router.push('/')} className="text-[25px] font-semibold tracking-tight">Instagram</button>
        <button type="button" onClick={() => router.push('/create-post')} aria-label="Create a post" className="rounded-xl p-2 text-white transition hover:bg-white/10 active:scale-90">
          <PlusSquare size={24} />
        </button>
      </header>

      <section className="page-enter flex justify-center px-3 pb-20 pt-7 sm:px-6 md:ml-[245px] md:pt-10">
        <div className="w-full max-w-[470px]">
          <div className="mb-7 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[.2em] text-white/35">Your feed</p>
              <h1 className="mt-1 text-xl font-semibold tracking-tight">Recent posts</h1>
            </div>
            <div className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-white/45">
              Latest
            </div>
          </div>

          {loading && (
            <div className="space-y-6">
              {[1, 2].map(item => (
                <div key={item} className="overflow-hidden rounded-2xl border border-white/[0.08] p-3">
                  <div className="skeleton mb-3 h-9 w-36 rounded-full bg-white/10" />
                  <div className="skeleton aspect-square rounded-xl bg-white/[0.07]" />
                  <div className="skeleton mt-4 h-3 w-24 rounded bg-white/10" />
                </div>
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-300">
              {error}
            </p>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-white/[0.025] px-6 py-20 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/[0.04]">
                <PlusSquare size={27} className="text-white/70" />
              </div>
              <p className="text-lg font-semibold">Your feed is quiet</p>
              <p className="mt-2 text-sm text-white/40">Share the first moment with your community.</p>
              <button type="button" onClick={() => router.push('/create-post')} className="mt-6 rounded-xl bg-[#0095f6] px-5 py-2.5 text-sm font-semibold shadow-lg shadow-blue-500/15 hover:bg-[#1877f2] hover:shadow-blue-500/25">
                Create your first post
              </button>
            </div>
          )}

          {posts.map((post, index) => {
            const name = post.profile?.username || post.profile?.full_name || 'User'
            return (
              <article key={post.id} style={{ animationDelay: `${Math.min(index, 5) * 65}ms` }} className="post-enter mb-6 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#080808] shadow-[0_12px_40px_rgba(0,0,0,.18)] transition-colors duration-300 hover:border-white/[0.16]">
                <div className="flex items-center justify-between px-4 py-3.5">
                  <button type="button" onClick={() => router.push(`/profile/${post.user_id}`)} className="group flex min-w-0 items-center gap-3 rounded-lg text-left">
                    {post.profile?.avatar_url ? (
                      <img src={post.profile.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-white/10 transition group-hover:ring-white/30" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#333] to-[#171717] text-sm font-semibold ring-2 ring-white/10">
                        {name[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white transition group-hover:text-white/75">{name}</p>
                      <p className="mt-0.5 text-[11px] text-white/40">{new Date(post.created_at).toLocaleDateString()}</p>
                    </div>
                  </button>
                  <button type="button" aria-label="More options" className="rounded-full p-2 text-white/40 hover:bg-white/[0.08] hover:text-white">
                    <MoreHorizontal size={20} />
                  </button>
                </div>

                <div className="overflow-hidden bg-[#101010]">
                  <img src={post.image_url} alt="Post" className="post-image max-h-[650px] w-full object-contain transition-transform duration-500 hover:scale-[1.015]" />
                </div>

                <div className="px-4 pb-4 pt-3">
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={() => handleLike(post)} disabled={liking.includes(post.id)} aria-label={post.liked ? 'Unlike post' : 'Like post'} aria-pressed={post.liked} className={`rounded-full p-1 transition-all hover:scale-110 active:scale-90 ${post.liked ? 'text-[#ff3040]' : 'text-white hover:text-[#ff6673]'}`}>
                      <Heart size={26} strokeWidth={1.9} fill={post.liked ? 'currentColor' : 'none'} className={post.liked ? 'drop-shadow-[0_0_9px_rgba(255,48,64,.35)]' : ''} />
                    </button>
                    <button type="button" onClick={() => router.push(`/comments/${post.id}`)} aria-label="View comments" className="rounded-full p-1 text-white transition hover:scale-110 hover:text-white/60 active:scale-90">
                      <MessageCircle size={25} strokeWidth={1.9} />
                    </button>
                  </div>

                  <p className="mt-2 text-sm font-semibold">{post.likes} {post.likes === 1 ? 'like' : 'likes'}</p>
                  {post.caption && (
                    <p className="mt-2 break-words text-sm leading-6 text-white/85">
                      <button type="button" onClick={() => router.push(`/profile/${post.user_id}`)} className="mr-2 inline font-semibold text-white hover:text-white/60">{name}</button>
                      {post.caption}
                    </p>
                  )}
                  <button type="button" onClick={() => router.push(`/comments/${post.id}`)} className="mt-2 text-xs text-white/40 transition hover:text-white/75">
                    View comments
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-white/10 bg-black/85 px-5 py-3 backdrop-blur-xl md:hidden">
        <button type="button" onClick={() => router.push('/')} aria-label="Home" className="rounded-xl p-2 text-white hover:bg-white/10"><Home size={23} /></button>
        <button type="button" onClick={() => router.push('/search')} aria-label="Search" className="rounded-xl p-2 text-white/60 hover:bg-white/10 hover:text-white"><Search size={23} /></button>
        <button type="button" onClick={() => router.push('/create-post')} aria-label="Create" className="rounded-xl p-2 text-white/60 hover:bg-white/10 hover:text-white"><PlusSquare size={23} /></button>
        <button type="button" onClick={() => router.push('/profile')} aria-label="Profile" className="rounded-xl p-2 text-white/60 hover:bg-white/10 hover:text-white"><UserRound size={23} /></button>
      </nav>
    </main>
  )
}
