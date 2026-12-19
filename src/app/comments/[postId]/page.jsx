
'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export default function Comments() {
  const { postId } = useParams()
  const router = useRouter()

  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [profiles, setProfiles] = useState([])
  const [user, setUser] = useState(null)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadPage() {
      try {
        const { data: auth } = await supabase.auth.getUser()
        setUser(auth.user)

        const { data: post, error } = await supabase
          .from('posts')
          .select('id, user_id, image_url, caption')
          .eq('id', postId)
          .single()

        if (error) throw error

        setPost(post)

        await loadComments()
      } catch (err) {
        setError(err.message)
      }

      setLoading(false)
    }

    if (postId) loadPage()
  }, [postId])

  async function loadComments() {
    const { data: comments, error } = await supabase
      .from('comments')
      .select('id, user_id, content, created_at')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })

    if (error) throw error

    setComments(comments || [])

    const ids = comments.map(item => item.user_id)

    if (ids.length > 0) {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, full_name')
        .in('id', ids)

      if (error) throw error
      setProfiles(data || [])
    } else {
      setProfiles([])
    }
  }

  async function handleComment(e) {
    e.preventDefault()

    if (!user) return router.push('/login')
    if (!comment.trim() || saving) return

    setSaving(true)
    setError('')

    const { error } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        user_id: user.id,
        content: comment.trim()
      })

    if (error) {
      setError(error.message)
    } else {
      setComment('')
      await loadComments()
    }

    setSaving(false)
  }

  if (loading) {
    return <main className="min-h-screen bg-black text-white p-10">Loading...</main>
  }

  if (!post) {
    return <main className="min-h-screen bg-black text-red-400 p-10">{error || 'Post not found'}</main>
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <section className="max-w-[600px] mx-auto p-5 py-8">

        <button
          onClick={() => router.back()}
          className="text-gray-400 mb-6"
        >
          ← Back
        </button>

        <div className="border border-[#262626] rounded-lg overflow-hidden">

          <img
            src={post.image_url}
            alt="Post"
            className="w-full max-h-[500px] object-contain bg-[#121212]"
          />

          {post.caption && (
            <p className="p-4 border-b border-[#262626] text-sm">
              {post.caption}
            </p>
          )}

          <div className="p-4">
            <h2 className="font-semibold mb-5">Comments</h2>

            {comments.length === 0 ? (
              <p className="text-gray-500 text-sm">No comments yet.</p>
            ) : (
              <div className="space-y-4">
                {comments.map(item => {
                  const profile = profiles.find(p => p.id === item.user_id)
                  const name = profile?.username || profile?.full_name || 'User'

                  return (
                    <div key={item.id} className="text-sm">
                      <span className="font-semibold mr-2">{name}</span>
                      <span>{item.content}</span>
                    </div>
                  )
                })}
              </div>
            )}

            <form onSubmit={handleComment} className="flex gap-2 mt-6 border-t border-[#262626] pt-4">
              <input
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 bg-transparent outline-none text-sm"
              />

              <button
                disabled={!comment.trim() || saving}
                className="text-[#0095f6] font-semibold text-sm disabled:opacity-40"
              >
                {saving ? 'Posting...' : 'Post'}
              </button>
            </form>

            {error && (
              <p className="text-red-400 text-sm mt-3">{error}</p>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
