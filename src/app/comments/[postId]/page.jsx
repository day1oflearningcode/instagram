'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export default function CommentsPage() {
  const { postId } = useParams()
  const router = useRouter()
  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [user, setUser] = useState(null)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function loadComments() {
    const { data, error } = await supabase.from('comments')
      .select('id, user_id, content, created_at, profiles(username, full_name, avatar_url)')
      .eq('post_id', postId).order('created_at', { ascending: true })
    if (error) throw error
    setComments(data || [])
  }

  useEffect(() => {
    let active = true

    async function loadPage() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        const { data: post, error } = await supabase.from('posts')
          .select('id, user_id, image_url, caption')
          .eq('id', postId).maybeSingle()
        if (error) throw error
        if (!post) throw new Error('Post not found')

        const { data: profile } = await supabase.from('profiles')
          .select('username, full_name').eq('id', post.user_id).maybeSingle()

        const { data: comments, error: commentsError } = await supabase.from('comments')
          .select('id, user_id, content, created_at, profiles(username, full_name, avatar_url)')
          .eq('post_id', postId).order('created_at', { ascending: true })
        if (commentsError) throw commentsError

        if (!active) return
        setUser(user)
        setPost({ ...post, profile })
        setComments(comments || [])
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPage()
    return () => { active = false }
  }, [postId])

  async function handleSubmit(e) {
    e.preventDefault()
    const content = comment.trim()
    if (!content || !user || submitting) return

    setSubmitting(true)
    setError('')
    try {
      const { error } = await supabase.from('comments').insert({
        post_id: postId, user_id: user.id, content
      })
      if (error) throw error
      await loadComments()
      setComment('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <main className="min-h-screen bg-black text-white p-6">Loading comments...</main>
  if (!post) return <main className="min-h-screen bg-black text-white p-6">{error || 'Post not found'}</main>

  const postName = post.profile?.username || post.profile?.full_name || 'User'

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="p-5 border-b border-[#262626] flex gap-5">
        <button onClick={() => router.back()}>←</button>
        <h1 className="font-semibold">Comments</h1>
      </header>

      <section className="max-w-[600px] mx-auto">
        <div className="flex gap-3 p-4 border-b border-[#262626]">
          <img src={post.image_url} alt="Post" className="w-16 h-16 object-cover rounded" />
          <div><p className="font-semibold text-sm">{postName}</p><p className="text-sm text-gray-400">{post.caption}</p></div>
        </div>

        <div className="p-4 space-y-5">
          {comments.length === 0 ? <p className="text-center text-gray-500 py-12">No comments yet.</p> :
            comments.map(item => {
              const name = item.profiles?.username || item.profiles?.full_name || 'User'
              return (
                <div key={item.id} className="flex gap-3">
                  {item.profiles?.avatar_url
                    ? <img src={item.profiles.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover" />
                    : <div className="w-9 h-9 rounded-full bg-[#262626] flex items-center justify-center">{name[0]?.toUpperCase()}</div>}
                  <div>
                    <p className="text-sm break-words"><strong className="mr-2">{name}</strong>{item.content}</p>
                    <p className="text-xs text-gray-500 mt-1">{new Date(item.created_at).toLocaleString()}</p>
                  </div>
                </div>
              )
            })}
        </div>

        {error && <p className="px-4 text-sm text-red-500">{error}</p>}
        <div className="sticky bottom-0 bg-black border-t border-[#262626] p-4">
          {user ? (
            <form onSubmit={handleSubmit} className="flex gap-3">
              <input value={comment} onChange={e => setComment(e.target.value)} maxLength={1000}
                placeholder="Add a comment..." className="flex-1 rounded-full bg-[#1a1a1a] px-4 py-3 text-sm outline-none" />
              <button disabled={submitting || !comment.trim()} className="text-[#0095f6] disabled:opacity-40">
                {submitting ? 'Posting...' : 'Post'}
              </button>
            </form>
          ) : <button onClick={() => router.push('/login')} className="text-[#0095f6]">Log in to comment</button>}
        </div>
      </section>
    </main>
  )
}
